import Link from "next/link";
import type { Metadata } from "next";
import { requireAdmin } from "@/lib/admin";
import { Logo } from "@/components/brand";

export const metadata: Metadata = { title: "Yönetim | Perseus İşletme", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireAdmin();
  return (
    <div className="min-h-[100svh] bg-paper lg:flex">
      <aside className="sticky top-3 m-3 hidden h-[calc(100svh-1.5rem)] w-[248px] shrink-0 flex-col rounded-[22px] bg-gradient-to-b from-[#1b1b1b] to-[#0e0e0e] p-3 text-white lg:flex">
        <div className="px-2 py-2.5"><Logo tone="light" href="/yonetim" sub="Yönetim" /></div>
        <p className="mx-3 mb-3 mt-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-red">Yalnızca admin</p>
        <nav className="flex flex-col gap-1 text-sm">
          <Link href="/yonetim" className="rounded-xl bg-white px-3.5 py-2.5 font-medium text-ink">Genel bakış</Link>
          <Link href="/app" className="rounded-xl px-3.5 py-2.5 text-white/75 hover:bg-white/10 hover:text-white">Panele dön</Link>
        </nav>
        <p className="mt-auto truncate px-3 pb-1 text-xs text-white/45">{user.email}</p>
      </aside>
      <header className="flex items-center justify-between rounded-b-[18px] bg-[#141414] px-4 py-3 text-white lg:hidden">
        <Logo tone="light" href="/yonetim" sub="Yönetim" />
        <Link href="/app" className="rounded-full bg-white/10 px-3 py-1.5 text-sm">Panele dön</Link>
      </header>
      <main className="min-w-0 flex-1 px-4 pb-10 pt-4 sm:px-6 lg:px-8 lg:pt-8">{children}</main>
    </div>
  );
}
