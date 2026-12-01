import Link from "next/link";

/** Perseus işareti: daire içinde yükselen üçgen (çırağın basamağı). */
export function Mark({ size = 28, tone = "bordo" }: { size?: number; tone?: "bordo" | "light" }) {
  const disc = tone === "light" ? "#ffffff" : "#5a0d14";
  const tri = tone === "light" ? "#5a0d14" : "#ffffff";
  return (
    <svg width={size} height={size} viewBox="0 0 28 28" aria-hidden>
      <circle cx="14" cy="14" r="13" fill={disc} />
      <path d="M8 19.5 14 7.5l6 12-6-3.2z" fill={tri} />
      <circle cx="20.5" cy="8" r="2.2" fill="#e8463c" />
    </svg>
  );
}

export function Logo({ tone = "bordo", href = "/", sub }: { tone?: "bordo" | "light"; href?: string; sub?: string }) {
  return (
    <Link href={href} className="flex items-center gap-2.5">
      <Mark tone={tone} />
      <span className="leading-none">
        <span className="block text-[17px] font-semibold tracking-[-0.04em]">Perseus</span>
        {sub && <span className="mt-1 block max-w-40 truncate text-[11px] opacity-60">{sub}</span>}
      </span>
    </Link>
  );
}

export function Arrow({ className = "" }: { className?: string }) {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden className={className}>
      <path d="M3.5 10.5 10.5 3.5M5 3.5h5.5V9" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Metin + kırmızı yuvarlak oklu hap düğme. */
export function Pill({ href, children, dark = false }: { href: string; children: React.ReactNode; dark?: boolean }) {
  const cls = `pill ${dark ? "pill-dark" : "pill-light"}`;
  const inner = (
    <>
      {children}
      <span className="pill-dot"><Arrow /></span>
    </>
  );
  return href.startsWith("#") ? <a href={href} className={cls}>{inner}</a> : <Link href={href} className={cls}>{inner}</Link>;
}
