// Ajan akisi uctan uca denemesi (yerel DB). Kullanim: npx tsx --env-file=.env scripts/agent-e2e.ts
import { db } from "../src/lib/db";
import { ensureChannel, ingestMessage } from "../src/lib/connectors/service";
import { decideTask, moduleStatus } from "../src/lib/agent/process";
import { generateWeeklyReport } from "../src/lib/agent/report";

function ok(c: unknown, m: string) { if (!c) { console.error("FAIL:", m); process.exitCode = 1; } else console.log("ok  :", m); }

async function main() {
  const email = `e2e-${Date.now()}@test.local`;
  const u = await db.user.create({ data: { email, passwordHash: "x" } });
  const b = await db.business.create({ data: { userId: u.id, name: "Test Pastane", category: "Pastane", city: "Izmir", tone: "samimi" } });
  for (const type of ["REVIEWS", "SOCIAL", "ADS"] as const)
    await db.module.create({ data: { businessId: b.id, type, level: 1, maxLevel: type === "ADS" ? 2 : 4 } });
  const ch = await ensureChannel(b.id, "GOOGLE");
  const mod = await db.module.findFirstOrThrow({ where: { businessId: b.id, type: "REVIEWS" } });
  try {
    // Seviye 1: oneri, gonderim yok
    await ingestMessage(b.id, ch.id, { externalConversationId: "r1", contactName: "Ayse Y.", body: "Cok guzel!", rating: 5 });
    let t = await db.agentTask.findFirstOrThrow({ where: { businessId: b.id }, orderBy: { createdAt: "desc" } });
    ok(t.status === "SUGGESTED" && !!t.draft, "L1 oneri olustu");
    ok((await db.message.count({ where: { direction: "OUTBOUND", conversation: { businessId: b.id } } })) === 0, "L1 gonderim yok");

    // Seviye 2: onay bekler, onaylayinca gider
    await db.module.update({ where: { id: mod.id }, data: { level: 2 } });
    await ingestMessage(b.id, ch.id, { externalConversationId: "r2", contactName: "Can D.", body: "Servis yavasti", rating: 2 });
    t = await db.agentTask.findFirstOrThrow({ where: { businessId: b.id }, orderBy: { createdAt: "desc" } });
    ok(t.status === "PENDING_APPROVAL", "L2 onay bekliyor");
    const r = await decideTask(b.id, t.id, "approve", "Duzenlenmis yanit");
    ok(r.ok && r.sent, "L2 onaylayinca gonderildi");
    ok((await db.message.count({ where: { direction: "OUTBOUND", body: "Duzenlenmis yanit" } })) === 1, "giden mesaj kaydi");

    // Seviye 3: 5 yildiz otomatik, 1 yildiz onaya
    await db.module.update({ where: { id: mod.id }, data: { level: 3 } });
    await ingestMessage(b.id, ch.id, { externalConversationId: "r3", contactName: "Elif S.", body: "Harika", rating: 5 });
    t = await db.agentTask.findFirstOrThrow({ where: { businessId: b.id }, orderBy: { createdAt: "desc" } });
    ok(t.status === "DONE" && !t.note?.includes("hata"), "L3 5 yildiz otomatik gitti");
    // 5 red -> dusme
    for (let i = 0; i < 5; i++) {
      await ingestMessage(b.id, ch.id, { externalConversationId: `bad${i}`, contactName: "X", body: "Berbat", rating: 1 });
      const bt = await db.agentTask.findFirstOrThrow({ where: { businessId: b.id }, orderBy: { createdAt: "desc" } });
      ok(bt.status === "PENDING_APPROVAL", `L3 1 yildiz onaya (${i})`);
      await decideTask(b.id, bt.id, "reject");
    }
    const after = await db.module.findUniqueOrThrow({ where: { id: mod.id } });
    const ev = await db.levelEvent.findMany({ where: { moduleId: mod.id } });
    ok(after.level === 2 && ev.length === 1, `reddedilince seviye 3 -> 2 (simdi ${after.level}), LevelEvent=${ev.length}`);
    console.log((await moduleStatus(mod.id, b.id)).decision);
    const rep = await generateWeeklyReport(b.id);
    console.log(rep.summary, JSON.stringify((rep.stats as { strengths: string[]; weaknesses: string[] }).weaknesses));
  } finally {
    await db.user.delete({ where: { id: u.id } });
    await db.$disconnect();
  }
}
main();
