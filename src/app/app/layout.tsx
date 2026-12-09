import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { Sidebar } from "@/components/sidebar";
import { isAdminEmail } from "@/lib/admin-email";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  if (!session?.user?.id) redirect("/giris");
  const business = await db.business.findUnique({
    where: { userId: session.user.id },
    include: { modules: { where: { type: "REVIEWS" }, select: { level: true } } },
  });
  const pending = business
    ? await db.approval.count({ where: { status: "PENDING", task: { businessId: business.id } } })
    : 0;
  return (
    <div className="min-h-[100svh] bg-paper lg:flex">
      <Sidebar
        business={business?.name ?? null}
        email={session.user.email ?? ""}
        pending={pending}
        level={business?.modules[0]?.level ?? 1}
        admin={isAdminEmail(session.user.email)}
      />
      <main className="min-w-0 flex-1 px-4 pb-10 pt-4 sm:px-6 lg:px-8 lg:pt-8">{children}</main>
    </div>
  );
}
