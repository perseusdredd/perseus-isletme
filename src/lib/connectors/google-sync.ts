import { db } from "@/lib/db";
import { getConnector } from "./index";
import { ingestMessage } from "./service";

type GoogleChannel = { id: string; businessId: string; accessToken: string | null; externalId: string | null };

/** Bir Google kanalının yorumlarını çeker; daha önce alınanları ve yanıtlananları atlar. Eklenen sayısını döner. */
export async function syncGoogleChannel(ch: GoogleChannel): Promise<number> {
  if (!ch.accessToken || !ch.externalId) return 0;
  let added = 0;
  const convs = await getConnector("GOOGLE").listConversations({ id: ch.id, type: "GOOGLE", externalId: ch.externalId });
  for (const c of convs) {
    const exists = await db.conversation.findFirst({
      where: { businessId: ch.businessId, channelId: ch.id, externalId: c.externalId },
      select: { id: true },
    });
    const first = c.messages.find((m) => m.inbound);
    const replied = c.messages.some((m) => !m.inbound);
    if (exists || !first || replied) continue; // yanıtlananlar ajana gitmez
    await ingestMessage(ch.businessId, ch.id, {
      externalConversationId: c.externalId,
      contactName: c.contactName,
      subject: c.subject,
      body: first.body,
      rating: first.rating,
      at: first.at,
    });
    added++;
  }
  return added;
}

/** Cron istek yetkisi: Authorization: Bearer <CRON_SECRET | WEBHOOK_SECRET>. Sır tanımsızsa kimse yetkili değildir. */
export function cronAuthorized(header: string | null, secret = process.env.CRON_SECRET ?? process.env.WEBHOOK_SECRET): boolean {
  if (!secret || !header?.startsWith("Bearer ")) return false;
  return header.slice(7) === secret;
}
