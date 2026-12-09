import { db } from "@/lib/db";
import type { ChannelKind } from "@/lib/connectors/types";

export type NoteKind = "STYLE" | "LIKE" | "DISLIKE" | "CAUTION";

/** Kisinin kanal icindeki tekil anahtari. IG/WA'da gonderen kimligi, digerlerinde ad. */
export function contactKeyFor(channel: ChannelKind, externalId: string | null | undefined, name: string): string {
  if ((channel === "INSTAGRAM" || channel === "WHATSAPP") && externalId) return externalId;
  return "ad:" + name.trim().toLocaleLowerCase("tr-TR");
}

/** Konusmanin kisisini bulur ya da olusturur ve konusmaya baglar. */
export async function ensureContactForConversation(conv: {
  id: string;
  businessId: string;
  externalId: string | null;
  contactName: string;
  contactId: string | null;
  channel: { type: string };
}) {
  if (conv.contactId) return conv.contactId;
  const channelType = conv.channel.type as ChannelKind;
  const contactKey = contactKeyFor(channelType, conv.externalId, conv.contactName);
  const contact = await db.contact.upsert({
    where: { businessId_channelType_contactKey: { businessId: conv.businessId, channelType, contactKey } },
    create: { businessId: conv.businessId, channelType, contactKey, displayName: conv.contactName },
    update: {},
  });
  await db.conversation.update({ where: { id: conv.id }, data: { contactId: contact.id } });
  return contact.id;
}

/** Kisiye baglanmamis eski konusmalari baglar (ozellik oncesi veriler icin). */
export async function linkOrphanConversations(businessId: string) {
  const orphans = await db.conversation.findMany({
    where: { businessId, contactId: null },
    select: { id: true, businessId: true, externalId: true, contactName: true, contactId: true, channel: { select: { type: true } } },
    take: 500,
  });
  for (const c of orphans) await ensureContactForConversation(c);
  return orphans.length;
}

export type NoteForPrompt = { kind: NoteKind; label: string | null; text: string };

const KIND_TR: Record<NoteKind, string> = {
  STYLE: "Nasıl cevap sever",
  LIKE: "Sever",
  DISLIKE: "Sevmez / istemez",
  CAUTION: "Dikkat",
};

/** Taslak isteminde kullanilacak kisa kisi hafizasi metni. Not yoksa bos. */
export function memoryText(notes: NoteForPrompt[]): string {
  if (!notes.length) return "";
  const lines: string[] = [];
  for (const kind of ["STYLE", "LIKE", "DISLIKE", "CAUTION"] as NoteKind[]) {
    const group = notes.filter((n) => n.kind === kind);
    if (!group.length) continue;
    lines.push(`${KIND_TR[kind]}:`);
    for (const n of group) lines.push(`- ${n.label ? `${n.label}: ` : ""}${n.text}`);
  }
  return lines.join("\n");
}

export async function notesForContact(contactId: string | null): Promise<NoteForPrompt[]> {
  if (!contactId) return [];
  return db.contactNote.findMany({
    where: { contactId },
    orderBy: { createdAt: "asc" },
    select: { kind: true, label: true, text: true },
    take: 60,
  });
}
