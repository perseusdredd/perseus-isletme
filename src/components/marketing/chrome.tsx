import Link from "next/link";
import { Logo, Mark } from "@/components/brand";

const links = [
  { href: "/#sorun", label: "Sorun" },
  { href: "/#cirak", label: "Çıraklık" },
  { href: "/#fark", label: "Fark" },
  { href: "/#yol", label: "Yol haritası" },
  { href: "/#fiyat", label: "Fiyat" },
];

/** Yüzen, buzlu cam üst çubuk: hero'nun üstünde ve kaydırınca da okunur. */
export function SiteHeader() {
  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-50 px-3 pt-3 sm:px-6 sm:pt-4">
      <div className="mx-auto flex max-w-[1400px] items-center justify-between gap-3">
        <div className="pointer-events-auto rounded-full bg-ink/75 px-4 py-2.5 text-white ring-1 ring-white/10 backdrop-blur-md">
          <Logo tone="light" />
        </div>
        <nav className="pointer-events-auto hidden items-center gap-1 rounded-full bg-ink/75 p-1.5 text-sm text-white/80 ring-1 ring-white/10 backdrop-blur-md md:flex">
          {links.map((l) => (
            <a key={l.href} href={l.href} className="rounded-full px-3.5 py-1.5 hover:bg-white/10 hover:text-white">{l.label}</a>
          ))}
        </nav>
        <div className="pointer-events-auto flex items-center gap-2">
          <Link href="/giris" className="hidden rounded-full bg-ink/75 px-4 py-2.5 text-sm text-white ring-1 ring-white/10 backdrop-blur-md sm:block">Giriş</Link>
          <Link href="/kayit" className="rounded-full bg-white px-4 py-2.5 text-sm font-medium text-ink shadow-sm">Ücretsiz başla</Link>
          <details className="relative md:hidden">
            <summary aria-label="Menü" className="flex h-10 w-10 cursor-pointer list-none items-center justify-center rounded-full bg-ink/75 text-white ring-1 ring-white/10 backdrop-blur-md">
              <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden><path d="M3 6h10M3 10h10" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
            </summary>
            <div className="absolute right-0 mt-2 w-56 rounded-3xl bg-ink/95 p-2 text-white shadow-2xl ring-1 ring-white/10 backdrop-blur-md">
              {links.map((l) => (
                <a key={l.href} href={l.href} className="block rounded-2xl px-4 py-3 text-sm hover:bg-white/10">{l.label}</a>
              ))}
              <Link href="/giris" className="block rounded-2xl px-4 py-3 text-sm hover:bg-white/10">Giriş yap</Link>
            </div>
          </details>
        </div>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="bg-ink text-white/70">
      <div className="mx-auto max-w-[1400px] px-5 pb-8 pt-16 sm:px-10">
        <div className="flex flex-col gap-10 border-b border-white/10 pb-12 md:flex-row md:items-end md:justify-between">
          <div>
            <Mark size={40} tone="light" />
            <p className="h-display mt-6 text-[clamp(48px,9vw,128px)] text-white">Perseus</p>
            <p className="mt-3 max-w-sm text-sm">Yerel esnafın yapay zekâ çırağı. Önce izler, siz güvendikçe işi devralır.</p>
          </div>
          <div className="grid grid-cols-2 gap-x-10 gap-y-3 text-sm">
            <Link href="/kayit" className="hover:text-white">Kayıt ol</Link>
            <Link href="/giris" className="hover:text-white">Giriş</Link>
            <Link href="/gizlilik" className="hover:text-white">Gizlilik</Link>
            <Link href="/veri-silme" className="hover:text-white">Veri silme</Link>
          </div>
        </div>
        <div className="meta mt-6 flex justify-between !text-white/40">
          <span>(2026)</span>
          <span>isletme.numanbayram.com</span>
        </div>
      </div>
    </footer>
  );
}
