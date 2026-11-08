import { db } from "@/lib/db";
import type { ChannelKind, ExternalMessage } from "./types";

/** Isletmenin ilgili tipte kanali yoksa olusturur. */
export async function ensureChannel(businessId: string, type: ChannelKind) {
  const found = await db.channel.findFirst({ where: { businessId, type } });
  if (found) return found;
  const label = { MOCK: "Demo", INSTAGRAM: "Instagram", GOOGLE: "Google Yorumlari" }[type];
  return db.channel.create({ data: { businessId, type, label } });
}

/** Gelen dis mesaji Conversation/Message olarak kaydeder. */
export async function ingestMessage(businessId: string, channelId: string, m: ExternalMessage) {
  const at = m.at ?? new Date();
  let conv = await db.conversation.findFirst({
    where: { businessId, channelId, externalId: m.externalConversationId },
  });
  if (!conv) {
    conv = await db.conversation.create({
      data: {
        businessId,
        channelId,
        externalId: m.externalConversationId,
        contactName: m.contactName,
        subject: m.subject,
        lastMessageAt: at,
      },
    });
  } else {
    await db.conversation.update({ where: { id: conv.id }, data: { lastMessageAt: at } });
  }
  return db.message.create({
    data: { conversationId: conv.id, direction: "INBOUND", status: "RECEIVED", body: m.body, rating: m.rating, createdAt: at },
  });
}
