import { db } from "@/lib/db";
import { getConnector } from "@/lib/connectors";
import {
  clampLevel, evaluateLevel, levelName, planAction, type ChannelKind, type LevelDecision, type ModuleKind, type Outcome,
} from "@/lib/apprenticeship";
import { generateDraft } from "./draft";
import { learnFromContact } from "./learn";
import { ensureContactForConversation, memoryText, notesForContact } from "@/lib/contacts";

/** Kanala gore hangi modulun ajani calisir. Reklam modulunde gelen mesaj yoktur. */
export function moduleForChannel(c: ChannelKind): ModuleKind {
  return c === "INSTAGRAM" || c === "WHATSAPP" ? "SOCIAL" : "REVIEWS";
}

async function ensureModule(businessId: string, type: ModuleKind) {
  const found = await db.module.findUnique({ where: { businessId_type: { businessId, type } } });
  if (found) return found;
  return db.module.create({
    data: { businessId, type, level: 1, maxLevel: type === "ADS" ? 2 : 4 },
  });
}

type ConvForSend = { id: string; externalId: string | null; channel: { id: string; type: ChannelKind; externalId: string | null } };

/** Baglayici uzerinden gonderir ve giden mesaji kaydeder. */
export async function deliver(conv: ConvForSend, body: string): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    const res = await getConnector(conv.channel.type).sendMessage(conv.channel, conv, body);
    if (!res.ok) return { ok: false, error: res.error ?? "Gonderilemedi" };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Gonderilemedi" };
  }
  const msg = await db.message.create({
    data: { conversationId: conv.id, direction: "OUTBOUND", status: "SENT", body },
  });
  await db.conversation.update({ where: { id: conv.id }, data: { lastMessageAt: msg.createdAt } });
  return { ok: true };
}

/** Gelen mesaj icin AgentTask + taslak olusturur; seviyeye gore oneri, onay veya otomatik gonderim. */
export async function processInbound(messageId: string) {
  const msg = await db.message.findUnique({
    where: { id: messageId },
    include: {
      tasks: { select: { id: true } },
      conversation: {
        include: { channel: true, business: true, messages: { orderBy: { createdAt: "asc" }, take: 30 } },
      },
    },
  });
  if (!msg || msg.direction !== "INBOUND" || msg.tasks.length > 0) return null;
  const conv = msg.conversation;
  const business = conv.business;
  const channelType = conv.channel.type as ChannelKind;
  const mod = await ensureModule(business.id, moduleForChannel(channelType));
  const level = clampLevel(mod.type as ModuleKind, mod.level);

  // Ayni konusmada karara baglanmamis eski taslaklar yeni mesajla gecersiz olur.
  await db.agentTask.deleteMany({
    where: {
      businessId: business.id,
      status: { in: ["SUGGESTED", "PENDING_APPROVAL"] },
      message: { conversationId: conv.id },
      OR: [{ approval: null }, { approval: { status: "PENDING" } }],
    },
  });

  const thread = conv.messages
    .filter((m) => m.createdAt <= msg.createdAt)
    .map((m) => ({ inbound: m.direction === "INBOUND", body: m.body, rating: m.rating }));
  const contactId = await ensureContactForConversation(conv);
  const memory = memoryText(await notesForContact(contactId));
  const { text, source } = await generateDraft({
    business,
    channel: channelType,
    contactName: conv.contactName,
    subject: conv.subject,
    thread,
    memory,
    businessId: business.id,
  });
  // Kisi hafizasini arka planda guncelle; taslagi ve webhook yanitini bekletmez.
  void learnFromContact(contactId).catch((e) =>
    console.error("[hafiza] öğrenme hatası:", e instanceof Error ? e.message : e),
  );

  const plan = planAction(level, { channel: channelType, rating: msg.rating, body: msg.body });
  const srcNote = source === "claude" ? "Claude taslağı" : "Sahte taslak (API anahtarı yok)";

  if (plan === "suggest") {
    return db.agentTask.create({
      data: {
        businessId: business.id, moduleId: mod.id, messageId: msg.id, levelAtTime: level,
        status: "SUGGESTED", draft: text, note: `${srcNote}. Seviye 1: yalnızca öneri, gönderilmez.`,
      },
    });
  }

  if (plan === "approval") {
    return db.agentTask.create({
      data: {
        businessId: business.id, moduleId: mod.id, messageId: msg.id, levelAtTime: level,
        status: "PENDING_APPROVAL", draft: text, note: `${srcNote}. Onayınızı bekliyor.`,
        approval: { create: {} },
      },
    });
  }

  // auto
  const sent = await deliver(conv, text);
  const task = await db.agentTask.create({
    data: {
      businessId: business.id, moduleId: mod.id, messageId: msg.id, levelAtTime: level,
      status: sent.ok ? "DONE" : "FAILED", draft: text,
      note: sent.ok ? `${srcNote}. Kural gereği otomatik gönderildi.` : `Otomatik gönderim hatası: ${sent.error}`,
    },
  });
  await applyLevelPolicy(mod.id);
  return task;
}

export type DecideResult =
  | { ok: true; sent: boolean; body: string; levelChanged?: { from: number; to: number } }
  | { ok: false; error: string; status: number };

/** Esnafin karari: approve (opsiyonel duzenlenmis metinle) veya reject. */
export async function decideTask(
  businessId: string,
  taskId: string,
  action: "approve" | "reject",
  editedBody?: string,
): Promise<DecideResult> {
  const task = await db.agentTask.findFirst({
    where: { id: taskId, businessId },
    include: {
      approval: true,
      module: true,
      message: { include: { conversation: { include: { channel: true } } } },
    },
  });
  if (!task) return { ok: false, error: "Görev bulunamadı", status: 404 };
  const open =
    task.status === "SUGGESTED" ||
    task.status === "PENDING_APPROVAL" ||
    (task.status === "FAILED" && task.approval?.status === "PENDING");
  if (!open) return { ok: false, error: "Bu görev zaten sonuçlandı", status: 409 };

  const before = task.module.level;
  const draft = task.draft ?? "";

  if (action === "reject") {
    await db.approval.upsert({
      where: { taskId },
      create: { taskId, status: "REJECTED", decidedAt: new Date() },
      update: { status: "REJECTED", decidedAt: new Date() },
    });
    await db.agentTask.update({ where: { id: taskId }, data: { status: "DONE", note: "Reddedildi." } });
    const d = await applyLevelPolicy(task.moduleId);
    return { ok: true, sent: false, body: draft, levelChanged: d.changed ? { from: before, to: d.toLevel } : undefined };
  }

  const body = (editedBody ?? draft).trim();
  if (!body) return { ok: false, error: "Yanıt boş olamaz", status: 400 };
  const edited = body !== draft.trim() ? body : null;

  // Seviye 1: ajan gondermez; esnaf metni kendisi gonderir.
  if (task.levelAtTime <= 1) {
    await db.approval.upsert({
      where: { taskId },
      create: { taskId, status: "APPROVED", editedBody: edited, decidedAt: new Date() },
      update: { status: "APPROVED", editedBody: edited, decidedAt: new Date() },
    });
    await db.agentTask.update({ where: { id: taskId }, data: { status: "DONE", note: "Öneri kullanıldı (seviye 1, ajan göndermedi)." } });
    const d = await applyLevelPolicy(task.moduleId);
    return { ok: true, sent: false, body, levelChanged: d.changed ? { from: before, to: d.toLevel } : undefined };
  }

  const conv = task.message?.conversation;
  if (!conv) return { ok: false, error: "Konuşma bulunamadı", status: 404 };
  const sent = await deliver({ ...conv, channel: { ...conv.channel, type: conv.channel.type as ChannelKind } }, body);
  if (!sent.ok) {
    await db.agentTask.update({ where: { id: taskId }, data: { status: "FAILED", note: `Gönderim hatası: ${sent.error}` } });
    await applyLevelPolicy(task.moduleId);
    return { ok: false, error: sent.error, status: 502 };
  }
  await db.approval.upsert({
    where: { taskId },
    create: { taskId, status: "APPROVED", editedBody: edited, decidedAt: new Date() },
    update: { status: "APPROVED", editedBody: edited, decidedAt: new Date() },
  });
  await db.agentTask.update({
    where: { id: taskId },
    data: { status: "DONE", note: edited ? "Düzenlenip onaylandı, gönderildi." : "Onaylandı, gönderildi." },
  });
  const d = await applyLevelPolicy(task.moduleId);
  return { ok: true, sent: true, body, levelChanged: d.changed ? { from: before, to: d.toLevel } : undefined };
}

/** Son seviye degisikliginden beri sonuclar (eskiden yeniye). */
export async function moduleOutcomes(moduleId: string): Promise<{ outcomes: Outcome[]; since: Date | null }> {
  const last = await db.levelEvent.findFirst({ where: { moduleId }, orderBy: { createdAt: "desc" } });
  const tasks = await db.agentTask.findMany({
    where: {
      moduleId,
      ...(last ? { createdAt: { gt: last.createdAt } } : {}),
      OR: [{ status: "FAILED" }, { status: "DONE" }],
    },
    orderBy: { createdAt: "asc" },
    include: { approval: true },
  });
  const outcomes: Outcome[] = [];
  for (const t of tasks) {
    if (t.status === "FAILED") outcomes.push("failed");
    else if (t.approval?.status === "REJECTED") outcomes.push("rejected");
    else outcomes.push("approved"); // onaylanan veya kurala gore otomatik gonderilen
  }
  return { outcomes, since: last?.createdAt ?? null };
}

export type ModuleStatus = {
  decision: LevelDecision;
  outcomes: Outcome[];
};

export async function moduleStatus(moduleId: string, businessId: string): Promise<ModuleStatus> {
  const mod = await db.module.findUniqueOrThrow({ where: { id: moduleId } });
  const { outcomes } = await moduleOutcomes(moduleId);
  const rep = await db.weeklyReport.findFirst({ where: { businessId }, orderBy: { weekStart: "desc" } });
  const decision = evaluateLevel({
    type: mod.type as ModuleKind,
    level: mod.level,
    outcomes,
    reportReviewed: !!rep?.reviewedAt,
  });
  return { decision, outcomes };
}

/** Dusme otomatik uygulanir (LevelEvent yazilir). Yukselme sadece oneridir. */
export async function applyLevelPolicy(
  moduleId: string,
): Promise<{ changed: false } | { changed: true; toLevel: number }> {
  const mod = await db.module.findUniqueOrThrow({ where: { id: moduleId } });
  const { decision } = await moduleStatus(moduleId, mod.businessId);
  if (decision.kind !== "demote") return { changed: false };
  await db.module.update({ where: { id: moduleId }, data: { level: decision.toLevel } });
  await db.levelEvent.create({
    data: { moduleId, fromLevel: mod.level, toLevel: decision.toLevel, reason: decision.reason },
  });
  return { changed: true, toLevel: decision.toLevel };
}

/** Esnaf yukselme onerisini onaylayinca seviye atlar. */
export async function acceptPromotion(businessId: string, moduleId: string): Promise<{ ok: boolean; error?: string; toLevel?: number }> {
  const mod = await db.module.findFirst({ where: { id: moduleId, businessId } });
  if (!mod) return { ok: false, error: "Modül bulunamadı" };
  const { decision } = await moduleStatus(moduleId, businessId);
  if (decision.kind !== "promote") return { ok: false, error: "Şu an yükselme önerisi yok" };
  await db.module.update({ where: { id: moduleId }, data: { level: decision.toLevel } });
  await db.levelEvent.create({
    data: {
      moduleId, fromLevel: mod.level, toLevel: decision.toLevel,
      reason: `Esnaf onayladı: ${decision.reason} (${levelName(decision.toLevel)})`,
    },
  });
  return { ok: true, toLevel: decision.toLevel };
}
