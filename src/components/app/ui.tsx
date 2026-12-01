import Link from "next/link";
import type { ReactNode } from "react";

/** Panel sayfa başlığı: küçük etiket, büyük başlık, açıklama, sağda eylemler. */
export function PageHead({ kicker, title, sub, actions }: { kicker?: string; title: ReactNode; sub?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {kicker && (
          <p className="meta flex items-center gap-2"><span className="h-1.5 w-1.5 rounded-full bg-red" />{kicker}</p>
        )}
        <h1 className="h-page mt-2">{title}</h1>
        {sub && <p className="mt-2 max-w-2xl text-[15px] text-soft">{sub}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

/** Sayı kartı: üstte etiket ve büyük sayı, altta gri şeritte açıklama. */
export function StatCard({ label, value, foot, href, tone }: { label: string; value: ReactNode; foot?: ReactNode; href?: string; tone?: "red" }) {
  const body = (
    <>
      <div className="p-4 sm:p-5">
        <p className="text-xs text-soft">{label}</p>
        <p className={`mt-2 text-[28px] font-semibold tabular-nums leading-none tracking-[-0.04em] ${tone === "red" ? "text-red-ink" : ""}`}>{value}</p>
      </div>
      {foot && <div className="card-foot flex items-center justify-between gap-2 px-4 py-2.5 text-xs text-soft sm:px-5">{foot}</div>}
    </>
  );
  return href ? (
    <Link href={href} className="card block transition-shadow hover:shadow-[0_0_0_1px_var(--line-2)]">{body}</Link>
  ) : (
    <div className="card">{body}</div>
  );
}

export function Card({ title, sub, actions, children, className = "", foot }: {
  title?: ReactNode; sub?: ReactNode; actions?: ReactNode; children?: ReactNode; className?: string; foot?: ReactNode;
}) {
  return (
    <section className={`card flex min-w-0 flex-col ${className}`}>
      {(title || actions) && (
        <div className="flex items-start justify-between gap-3 px-5 pt-5">
          <div className="min-w-0">
            {title && <h2 className="text-[17px] font-semibold tracking-[-0.03em]">{title}</h2>}
            {sub && <p className="mt-0.5 text-sm text-soft">{sub}</p>}
          </div>
          {actions}
        </div>
      )}
      <div className="flex-1 p-5">{children}</div>
      {foot && <div className="card-foot px-5 py-3 text-xs text-soft">{foot}</div>}
    </section>
  );
}

export function LevelBar({ level, max = 4, size = "md" }: { level: number; max?: number; size?: "sm" | "md" }) {
  return (
    <div className="flex gap-1" aria-label={`Seviye ${level} / 4`}>
      {[1, 2, 3, 4].map((l) => (
        <span
          key={l}
          title={l > max ? "Bu modülde kapalı" : undefined}
          className={`${size === "sm" ? "h-1" : "h-1.5"} flex-1 rounded-full ${l > max ? "bg-paper" : l <= level ? "bg-red" : "bg-paper-2"}`}
        />
      ))}
    </div>
  );
}

export function Chevron() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden className="shrink-0 text-mute">
      <path d="m6 4 4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Notice({ tone = "info", children }: { tone?: "info" | "ok" | "warn"; children: ReactNode }) {
  const cls = tone === "ok" ? "bg-ok-bg text-ok" : tone === "warn" ? "bg-warn-bg text-warn" : "bg-red/[0.07] text-red-ink";
  return <p role="status" className={`rounded-xl px-3.5 py-2.5 text-sm ${cls}`}>{children}</p>;
}
