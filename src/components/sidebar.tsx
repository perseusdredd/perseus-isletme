"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { logout } from "@/lib/actions";
import { Logo } from "@/components/brand";

const LEVEL = ["", "İzler", "Hazırlar", "Yapar", "Yürütür"];

const I = {
  today: "M3 10.5 10 4l7 6.5V17a1 1 0 0 1-1 1h-3.5v-5h-5v5H4a1 1 0 0 1-1-1z",
  inbox: "M3 11h4l1.5 2.5h3L13 11h4M4.5 5h11L17 11v5a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-5z",
  ladder: "M6 3v14M14 3v14M6 6h8M6 10h8M6 14h8",
  people: "M7.5 9.5a2.75 2.75 0 1 0 0-5.5 2.75 2.75 0 0 0 0 5.5ZM2.5 16.5c.4-2.6 2.4-4.3 5-4.3s4.6 1.7 5 4.3M13 4.3a2.6 2.6 0 0 1 0 5M14.6 12.4c1.6.5 2.7 2 2.9 4.1",
  report: "M4 17V9m4 8V5m4 12v-6m4 6V8",
  settings: "M10 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5ZM10 2.5v2m0 11v2m7.5-7.5h-2m-11 0h-2m12.3-5.3-1.4 1.4m-7.8 7.8-1.4 1.4m0-10.6 1.4 1.4m7.8 7.8 1.4 1.4",
  shield: "M10 2.5 4 5v4.5c0 3.7 2.6 6.9 6 8 3.4-1.1 6-4.3 6-8V5z",
  out: "M8 4H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3m5-3 3-3-3-3m3 3H8",
};

function Icon({ d }: { d: string }) {
  return (
    <svg width="18" height="18" viewBox="0 0 20 20" aria-hidden className="shrink-0">
      <path d={d} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

const items = [
  { href: "/app", label: "Bugün", icon: I.today },
  { href: "/app/gelen-kutusu", label: "Gelen kutusu", icon: I.inbox, badge: true },
  { href: "/app/kisiler", label: "Kişiler", icon: I.people },
  { href: "/app/ciraklik", label: "Çıraklık", icon: I.ladder },
  { href: "/app/rapor", label: "Haftalık rapor", icon: I.report },
  { href: "/app/ayarlar", label: "Ayarlar", icon: I.settings },
];

function isActive(path: string, href: string) {
  if (href === "/app") return path === "/app" || path.startsWith("/app/dashboard");
  if (href === "/app/gelen-kutusu") return path.startsWith(href) || path.startsWith("/app/inbox");
  if (href === "/app/rapor") return path.startsWith(href) || path.startsWith("/app/report");
  if (href === "/app/ciraklik") return path.startsWith(href) || path.startsWith("/app/apprenticeship");
  return path.startsWith(href);
}

function Nav({ path, pending, onPick, admin }: { path: string; pending: number; onPick?: () => void; admin?: boolean }) {
  return (
    <nav className="space-y-0.5">
      {items.map((i) => {
        const active = isActive(path, i.href);
        return (
          <Link
            key={i.href}
            href={i.href}
            onClick={onPick}
            aria-current={active ? "page" : undefined}
            className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-[14px] transition-colors ${
              active ? "bg-white text-ink shadow-sm" : "text-white/75 hover:bg-white/10 hover:text-white"
            }`}
          >
            <Icon d={i.icon} />
            <span className="flex-1">{i.label}</span>
            {i.badge && pending > 0 && (
              <span className={`min-w-5 rounded-full px-1.5 text-center text-[11px] font-semibold leading-5 ${active ? "bg-red text-white" : "bg-red text-white"}`}>
                {pending}
              </span>
            )}
          </Link>
        );
      })}
      {admin && (
        <Link
          href="/yonetim"
          onClick={onPick}
          className="mt-3 flex items-center gap-3 rounded-xl px-3 py-2.5 text-[14px] text-white/75 ring-1 ring-white/10 transition-colors hover:bg-white/10 hover:text-white"
        >
          <Icon d={I.shield} />
          <span className="flex-1">Yönetim</span>
        </Link>
      )}
    </nav>
  );
}

function LevelCard({ level }: { level: number }) {
  return (
    <Link href="/app/ciraklik" className="block rounded-2xl bg-black/25 p-3.5 ring-1 ring-white/10 hover:bg-black/35">
      <p className="meta !text-white/50">Çırağın seviyesi · yorumlar</p>
      <p className="mt-1.5 text-lg font-semibold tracking-[-0.03em] text-white">
        {level} · {LEVEL[level]}
      </p>
      <div className="mt-2.5 flex gap-1">
        {[1, 2, 3, 4].map((l) => (
          <span key={l} className={`h-1 flex-1 rounded-full ${l <= level ? "bg-red" : "bg-white/15"}`} />
        ))}
      </div>
    </Link>
  );
}

function Logout() {
  return (
    <form action={logout}>
      <button className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-[14px] text-white/55 hover:bg-white/10 hover:text-white">
        <Icon d={I.out} /> Çıkış yap
      </button>
    </form>
  );
}

export function Sidebar({ business, email, pending, level, admin = false }: { business: string | null; email: string; pending: number; level: number; admin?: boolean }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [open]);
  const sub = business ?? email;

  return (
    <>
      {/* Masaüstü: yüzen deri kenar çubuğu */}
      <aside className="sticky top-0 hidden h-[100svh] w-[272px] shrink-0 p-3 lg:block">
        <div className="leather relative flex h-full flex-col overflow-hidden rounded-[22px] p-3 text-white shadow-[0_20px_40px_-20px_rgba(26,6,7,.6)]">
          <div aria-hidden className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/10 via-black/25 to-black/55" />
          <div className="relative flex h-full flex-col">
            <div className="px-2 py-2.5"><Logo tone="light" href="/app" sub={sub} /></div>
            <div className="mt-5 flex-1"><Nav path={path} pending={pending} admin={admin} /></div>
            <LevelCard level={level} />
            <div className="mt-2"><Logout /></div>
          </div>
        </div>
      </aside>

      {/* Telefon: üst çubuk + açılır menü */}
      <header className="sticky top-0 z-40 flex items-center justify-between border-b border-line bg-paper/90 px-4 py-3 backdrop-blur lg:hidden">
        <Logo href="/app" sub={sub} />
        <div className="flex items-center gap-2">
          {pending > 0 && (
            <Link href="/app/gelen-kutusu" className="chip bg-red text-white">{pending} onay</Link>
          )}
          <button
            onClick={() => setOpen(true)}
            aria-label="Menüyü aç"
            aria-expanded={open}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-white shadow-sm ring-1 ring-line"
          >
            <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden><path d="M3 6h10M3 10h10" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
          </button>
        </div>
      </header>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Menü">
          <button aria-label="Menüyü kapat" onClick={() => setOpen(false)} className="absolute inset-0 bg-black/40" />
          <div className="leather absolute inset-y-2 right-2 flex w-[min(300px,86vw)] flex-col overflow-hidden rounded-[22px] p-3 text-white">
            <div aria-hidden className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/10 to-black/55" />
            <div className="relative flex h-full flex-col">
              <div className="flex items-center justify-between px-2 py-2">
                <Logo tone="light" href="/app" sub={sub} />
                <button onClick={() => setOpen(false)} aria-label="Kapat" className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10">
                  <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden><path d="m3 3 8 8M11 3l-8 8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
                </button>
              </div>
              <div className="mt-5 flex-1"><Nav path={path} pending={pending} admin={admin} onPick={() => setOpen(false)} /></div>
              <LevelCard level={level} />
              <div className="mt-2"><Logout /></div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
