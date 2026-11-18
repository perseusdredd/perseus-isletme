"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getBusiness } from "@/app/api/inbox/session";
import { db } from "@/lib/db";
import { getConnector } from "@/lib/connectors";
import { fakeMessage } from "@/lib/connectors/mock";
import { ensureChannel, ingestMessage } from "@/lib/connectors/service";

function channelType(fd: FormData) {
  const t = String(fd.get("type"));
  return t === "GOOGLE" ? "GOOGLE" : t === "WHATSAPP" ? "WHATSAPP" : "INSTAGRAM";
}

async function need() {
  const b = await getBusiness();
  if (!b) redirect("/giris");
  return b;
}

/** Anahtar yokken kanali mock modda etkinlestirir ve bir ornek mesaj dusurur. */
export async function enableMockChannel(fd: FormData) {
  const b = await need();
  const type = channelType(fd);
  const ch = await ensureChannel(b.id, type);
  await db.channel.update({ where: { id: ch.id }, data: { active: true } });
  await ingestMessage(b.id, ch.id, fakeMessage(type));
  revalidatePath("/app/ayarlar");
  redirect(`/app/ayarlar?kanal=${type.toLowerCase()}&durum=mock-acik`);
}

/** Kanal baglantisini keser; tokenlari siler. */
export async function disconnectChannel(fd: FormData) {
  const b = await need();
  const type = channelType(fd);
  await db.channel.updateMany({
    where: { businessId: b.id, type },
    data: { accessToken: null, refreshToken: null, tokenExpiresAt: null, externalId: null, accountName: null, active: false },
  });
  revalidatePath("/app/ayarlar");
  redirect(`/app/ayarlar?kanal=${type.toLowerCase()}&durum=kesildi`);
}

/** Google yorumlarini ceker; daha once alinmis yorumlari atlar. */
export async function syncGoogleReviews() {
  const b = await need();
  const ch = await db.channel.findFirst({ where: { businessId: b.id, type: "GOOGLE", active: true } });
  let added = 0;
  if (ch?.accessToken && ch.externalId) {
    const convs = await getConnector("GOOGLE").listConversations(ch);
    for (const c of convs) {
      const exists = await db.conversation.findFirst({
        where: { businessId: b.id, channelId: ch.id, externalId: c.externalId },
        select: { id: true },
      });
      const first = c.messages.find((m) => m.inbound);
      const replied = c.messages.some((m) => !m.inbound);
      if (exists || !first || replied) continue; // yanitlananlar ajana gitmez
      await ingestMessage(b.id, ch.id, {
        externalConversationId: c.externalId,
        contactName: c.contactName,
        subject: c.subject,
        body: first.body,
        rating: first.rating,
        at: first.at,
      });
      added++;
    }
  }
  revalidatePath("/app/ayarlar");
  redirect(`/app/ayarlar?kanal=google&durum=senkron&adet=${added}`);
}

/** WhatsApp Cloud API: Phone Number ID ve kalici erisim anahtarini kaydeder (anahtar yalnizca sunucuda tutulur). */
export async function connectWhatsapp(fd: FormData) {
  const b = await need();
  const phoneId = String(fd.get("phoneNumberId") ?? "").replace(/\D/g, "");
  const token = String(fd.get("accessToken") ?? "").replace(/[\s"']/g, "");
  if (!phoneId || !token) redirect("/app/ayarlar?kanal=whatsapp&durum=eksik");
  const taken = await db.channel.findFirst({
    where: { type: "WHATSAPP", externalId: phoneId, NOT: { businessId: b.id } },
    select: { id: true },
  });
  if (taken) redirect("/app/ayarlar?kanal=whatsapp&durum=kullanimda");
  let accountName = `WhatsApp ${phoneId.slice(-4)}`;
  try {
    const r = await fetch(`https://graph.facebook.com/v21.0/${phoneId}?fields=display_phone_number,verified_name`, {
      headers: { authorization: `Bearer ${token}` },
    });
    if (!r.ok) redirect("/app/ayarlar?kanal=whatsapp&durum=hata");
    const j = (await r.json()) as { display_phone_number?: string; verified_name?: string };
    accountName = [j.verified_name, j.display_phone_number].filter(Boolean).join(" ") || accountName;
  } catch (e) {
    if (e instanceof Error && e.message === "NEXT_REDIRECT") throw e;
    redirect("/app/ayarlar?kanal=whatsapp&durum=hata");
  }
  const data = { externalId: phoneId, accessToken: token, accountName, active: true, tokenExpiresAt: null };
  const found = await db.channel.findFirst({ where: { businessId: b.id, type: "WHATSAPP" } });
  if (found) await db.channel.update({ where: { id: found.id }, data });
  else await db.channel.create({ data: { ...data, businessId: b.id, type: "WHATSAPP", label: "WhatsApp" } });
  revalidatePath("/app/ayarlar");
  redirect("/app/ayarlar?kanal=whatsapp&durum=bagli");
}
