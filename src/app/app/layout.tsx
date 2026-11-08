import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { Sidebar } from "@/components/sidebar";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  if (!session?.user?.id) redirect("/giris");
  const business = await db.business.findUnique({ where: { userId: session.user.id } });
  return (
    <div className="min-h-screen bg-neutral-50 md:flex">
      <Sidebar business={business?.name ?? null} email={session.user.email ?? ""} />
      <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
    </div>
  );
}
