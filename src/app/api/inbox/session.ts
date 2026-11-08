import { auth } from "@/auth";
import { db } from "@/lib/db";

export async function getBusiness() {
  const session = await auth();
  if (!session?.user?.id) return null;
  return db.business.findUnique({ where: { userId: session.user.id } });
}
