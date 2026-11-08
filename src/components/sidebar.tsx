"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { logout } from "@/lib/actions";

const items = [
  { href: "/app", label: "Dashboard" },
  { href: "/app/gelen-kutusu", label: "Gelen Kutusu" },
  { href: "/app/ciraklik", label: "Ciraklik" },
  { href: "/app/rapor", label: "Rapor" },
  { href: "/app/ayarlar", label: "Ayarlar" },
];

export function Sidebar({ business, email }: { business: string | null; email: string }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  return (
    <aside className="border-b border-neutral-200 bg-white md:sticky md:top-0 md:h-screen md:w-60 md:shrink-0 md:border-b-0 md:border-r">
      <div className="flex items-center justify-between px-4 py-3">
        <div>
          <div className="text-lg font-bold text-indigo-700">Perseus</div>
          <div className="max-w-40 truncate text-xs text-neutral-500">{business ?? email}</div>
        </div>
        <button onClick={() => setOpen(!open)} aria-label="Menu" className="rounded-lg border px-3 py-1.5 text-sm md:hidden">
          Menu
        </button>
      </div>
      <nav className={`${open ? "block" : "hidden"} space-y-1 px-2 pb-3 md:block`}>
        {items.map((i) => {
          const active = i.href === "/app" ? path === "/app" : path.startsWith(i.href);
          return (
            <Link key={i.href} href={i.href} onClick={() => setOpen(false)}
              className={`block rounded-lg px-3 py-2 text-sm font-medium ${active ? "bg-indigo-50 text-indigo-700" : "text-neutral-700 hover:bg-neutral-100"}`}>
              {i.label}
            </Link>
          );
        })}
        <form action={logout}>
          <button className="mt-2 w-full rounded-lg px-3 py-2 text-left text-sm text-neutral-500 hover:bg-neutral-100">Cikis yap</button>
        </form>
      </nav>
    </aside>
  );
}
