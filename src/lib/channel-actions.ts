"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getBusiness } from "@/app/api/inbox/session";
import { db } from "@/lib/db";
import { getConnector } from "@/lib/connectors";
import { fakeMessage } from "@/lib/connectors/mock";
import { ensureChannel, ingestMessage } from "@/lib/connectors/service";

async function need() {
  const b = await getBusiness();
  if (!b) redirect("/giris");
  return b;
}

/** Anahtar yokken kanali mock modda etkinlestirir ve bir ornek mesaj dusurur. */
export async function enableMockChannel(fd: FormData) {
  const b = await need();
  const type = String(fd.get("type")) === "GOOGLE" ? "GOOGLE" : "INSTAGRAM";
  const ch = await ensureChannel(b.id, type);
  await db.channel.update({ where: { id: ch.id }, data: { active: true } });
  await ingestMessage(b.id, ch.id, fakeMessage(type));
  revalidatePath("/app/ayarlar");
  redirect(`/app/ayarlar?kanal=${type.toLowerCase()}&durum=mock-acik`);
}

/** Kanal baglantisini keser; tokenlari siler. */
export async function disconnectChannel(fd: FormData) {
  const b = await need();
  const type = String(fd.get("type")) === "GOOGLE" ? "GOOGLE" : "INSTAGRAM";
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
