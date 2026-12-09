"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/admin";
import { decryptSecret, encryptSecret } from "@/lib/crypto";
import { testKey } from "@/lib/agent/ai";

async function target(fd: FormData) {
  await requireAdmin();
  const id = String(fd.get("businessId") ?? "");
  const b = await db.business.findUnique({ where: { id }, select: { id: true, aiKeyEnc: true } });
  if (!b) redirect("/yonetim");
  return b;
}

const back = (id: string, durum: string) => redirect(`/yonetim?b=${id}&sekme=anahtar&durum=${durum}#ayrinti`);

/** Yeni anahtarı önce dener; geçerliyse şifreleyip kaydeder. */
export async function saveBusinessKey(fd: FormData) {
  const b = await target(fd);
  const key = String(fd.get("key") ?? "").trim();
  if (!/^sk-ant-[A-Za-z0-9_-]{20,}$/.test(key)) back(b.id, "bicim");
  const t = await testKey(key);
  if (!t.ok) back(b.id, "gecersiz");
  await db.business.update({
    where: { id: b.id },
    data: { aiKeyEnc: encryptSecret(key), aiKeyLast4: key.slice(-4), aiKeySetAt: new Date(), aiKeyCheckedAt: new Date(), aiKeyOk: true },
  });
  revalidatePath("/yonetim");
  back(b.id, "kaydedildi");
}

export async function checkBusinessKey(fd: FormData) {
  const b = await target(fd);
  if (!b.aiKeyEnc) back(b.id, "yok");
  let ok = false;
  try {
    ok = (await testKey(decryptSecret(b.aiKeyEnc!))).ok;
  } catch {
    ok = false;
  }
  await db.business.update({ where: { id: b.id }, data: { aiKeyCheckedAt: new Date(), aiKeyOk: ok } });
  revalidatePath("/yonetim");
  back(b.id, ok ? "test-ok" : "test-hata");
}

/** Anahtarı siler; işletme ortak anahtara döner. */
export async function removeBusinessKey(fd: FormData) {
  const b = await target(fd);
  await db.business.update({
    where: { id: b.id },
    data: { aiKeyEnc: null, aiKeyLast4: null, aiKeySetAt: null, aiKeyCheckedAt: null, aiKeyOk: null },
  });
  revalidatePath("/yonetim");
  back(b.id, "kaldirildi");
}
