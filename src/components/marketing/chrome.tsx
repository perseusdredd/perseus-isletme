import Link from "next/link";

const links = [
  { href: "#sorun", label: "Sorun" },
  { href: "#cirak", label: "Çıraklık" },
  { href: "#fark", label: "Fark" },
  { href: "#yol", label: "Yol haritası" },
  { href: "#fiyat", label: "Fiyat" },
];

export function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2 font-[family-name:var(--font-display)] text-xl font-semibold">
      <svg width="28" height="28" viewBox="0 0 28 28" aria-hidden>
        <circle cx="14" cy="14" r="13" fill="#1d2a44" />
        <path d="M8 19 14 7l6 12-6-3z" fill="#f2a65a" />
      </svg>
      Perseus
    </Link>
  );
}

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-[#1d2a44]/10 bg-[#fbf6ec]/90 text-[#1d2a44] backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
        <Logo />
        <nav className="hidden items-center gap-6 text-sm md:flex">
          {links.map((l) => (
            <a key={l.href} href={l.href} className="text-[#1d2a44]/75 hover:text-[#1d2a44]">{l.label}</a>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <Link href="/giris" className="hidden px-3 py-2 text-sm font-medium sm:block">Giriş</Link>
          <Link href="/kayit" className="rounded-full bg-[#1d2a44] px-4 py-2 text-sm font-medium text-[#fbf6ec]">Ücretsiz başla</Link>
          <details className="relative md:hidden">
            <summary className="flex h-10 w-10 cursor-pointer list-none items-center justify-center rounded-full border border-[#1d2a44]/20" aria-label="Menü">
              <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden><path d="M2 5h14M2 9h14M2 13h14" stroke="#1d2a44" strokeWidth="1.8" strokeLinecap="round" /></svg>
            </summary>
            <div className="absolute right-0 mt-2 w-52 rounded-2xl border border-[#1d2a44]/10 bg-[#fbf6ec] p-2 shadow-xl">
              {links.map((l) => (
                <a key={l.href} href={l.href} className="block rounded-xl px-3 py-2.5 text-sm hover:bg-[#1d2a44]/5">{l.label}</a>
              ))}
              <Link href="/giris" className="block rounded-xl px-3 py-2.5 text-sm hover:bg-[#1d2a44]/5">Giriş yap</Link>
            </div>
          </details>
        </div>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="bg-[#1d2a44] text-[#fbf6ec]/80">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-10 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div>
          <p className="font-[family-name:var(--font-display)] text-xl text-[#fbf6ec]">Perseus</p>
          <p className="mt-1 text-sm">Yerel esnafın yapay zeka çırağı.</p>
        </div>
        <div className="flex gap-5 text-sm">
          <Link href="/giris">Giriş</Link>
          <Link href="/kayit">Kayıt ol</Link>
          <Link href="/gizlilik">Gizlilik</Link>
          <Link href="/veri-silme">Veri silme</Link>
        </div>
      </div>
    </footer>
  );
}
