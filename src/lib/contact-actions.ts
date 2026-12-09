"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getBusiness } from "@/app/api/inbox/session";
import { db } from "@/lib/db";

const KINDS = ["STYLE", "LIKE", "DISLIKE", "CAUTION"] as const;
type Kind = (typeof KINDS)[number];

async function ownContact(fd: FormData) {
  const b = await getBusiness();
  if (!b) redirect("/giris");
  const id = String(fd.get("contactId") ?? "");
  const c = await db.contact.findFirst({ where: { id, businessId: b.id }, select: { id: true } });
  if (!c) redirect("/app/kisiler");
  return c.id;
}

const back = (id: string, q = "") => redirect(`/app/kisiler?k=${id}${q}`);

/** Esnafin elle ekledigi not. */
export async function addContactNote(fd: FormData) {
  const contactId = await ownContact(fd);
  const raw = String(fd.get("kind") ?? "");
  const kind: Kind = (KINDS as readonly string[]).includes(raw) ? (raw as Kind) : "LIKE";
  const text = String(fd.get("text") ?? "").trim().slice(0, 120);
  const label = kind === "STYLE" ? String(fd.get("label") ?? "").trim().slice(0, 30) || null : null;
  if (!text) back(contactId, "&hata=bos");
  await db.contactNote.create({ data: { contactId, kind, label, text, origin: "USER", evidence: "Elle eklendi" } });
  revalidatePath("/app/kisiler");
  back(contactId);
}

export async function deleteContactNote(fd: FormData) {
  const contactId = await ownContact(fd);
  const noteId = String(fd.get("noteId") ?? "");
  await db.contactNote.deleteMany({ where: { id: noteId, contactId } });
  revalidatePath("/app/kisiler");
  back(contactId);
}

/** Kisinin tum hafizasini siler; cirak sonraki mesajlardan yeniden ogrenir. */
export async function clearContactMemory(fd: FormData) {
  const contactId = await ownContact(fd);
  if (String(fd.get("onay") ?? "") !== "evet") back(contactId, "&sil=sor");
  await db.$transaction([
    db.contactNote.deleteMany({ where: { contactId } }),
    db.contact.update({ where: { id: contactId }, data: { learnedUntil: new Date() } }),
  ]);
  revalidatePath("/app/kisiler");
  back(contactId, "&durum=silindi");
}
