import { notFound, redirect } from "next/navigation";
import { auth } from "@/auth";
import { isAdminEmail } from "@/lib/admin-email";

export { isAdminEmail };

/** Sayfa ve sunucu işlemleri için: admin değilse sayfa yokmuş gibi davranır. */
export async function requireAdmin() {
  const session = await auth();
  if (!session?.user?.id) redirect("/giris");
  if (!isAdminEmail(session.user.email)) notFound();
  return session.user;
}
