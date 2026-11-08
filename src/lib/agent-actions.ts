"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { acceptPromotion } from "@/lib/agent/process";

async function businessId() {
  const s = await auth();
  if (!s?.user?.id) return null;
  return (await db.business.findUnique({ where: { userId: s.user.id }, select: { id: true } }))?.id ?? null;
}

export async function acceptPromotionAction(fd: FormData) {
  const bid = await businessId();
  const moduleId = String(fd.get("moduleId") ?? "");
  if (!bid || !moduleId) return;
  await acceptPromotion(bid, moduleId);
  revalidatePath("/app/ciraklik");
  revalidatePath("/app");
}

export async function markReportReviewedAction(fd: FormData) {
  const bid = await businessId();
  const id = String(fd.get("reportId") ?? "");
  if (!bid || !id) return;
  await db.weeklyReport.updateMany({ where: { id, businessId: bid }, data: { reviewedAt: new Date() } });
  revalidatePath("/app/rapor");
  revalidatePath("/app/ciraklik");
}
