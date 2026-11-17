import Link from "next/link";

const LEVELS = ["", "İzler", "Hazırlar", "Yapar", "Yürütür"];

export type ModuleCardData = {
  title: string;
  level: number;
  maxLevel: number;
  demo: boolean;
  pending: number;
  lastActivity: { text: string; at: Date } | null;
  href: string;
};

function ago(d: Date) {
  const m = Math.floor((Date.now() - d.getTime()) / 60000);
  if (m < 1) return "az önce";
  if (m < 60) return `${m} dk önce`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} sa önce`;
  return `${Math.floor(h / 24)} gün önce`;
}

export function ModuleCard({ m }: { m: ModuleCardData }) {
  return (
    <div className="flex flex-col rounded-xl bg-white p-4 ring-1 ring-neutral-200">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-medium text-neutral-500">{m.title}</h2>
        {m.demo && (
          <span className="rounded-full bg-neutral-100 px-2 py-0.5 text-xs text-neutral-500">Demo</span>
        )}
      </div>
      <div className="mt-1 text-xl font-semibold">
        Seviye {m.level}: {LEVELS[m.level]}
      </div>
      <div className="mt-2 flex gap-1" aria-label={`Seviye ${m.level} / ${m.maxLevel}`}>
        {Array.from({ length: m.maxLevel }, (_, i) => (
          <span key={i} className={`h-1.5 flex-1 rounded-full ${i < m.level ? "bg-neutral-900" : "bg-neutral-200"}`} />
        ))}
      </div>
      <div className="mt-4 flex items-baseline gap-2">
        <span className="text-2xl font-bold">{m.pending}</span>
        <span className="text-sm text-neutral-500">bekleyen onay</span>
      </div>
      <div className="mt-3 min-h-10 border-t border-neutral-100 pt-3 text-sm">
        {m.lastActivity ? (
          <>
            <div className="line-clamp-2 text-neutral-700">{m.lastActivity.text}</div>
            <div className="mt-0.5 text-xs text-neutral-400">{ago(m.lastActivity.at)}</div>
          </>
        ) : (
          <div className="text-neutral-400">Henüz aktivite yok.</div>
        )}
      </div>
      <Link href={m.href} className="mt-3 text-sm font-medium text-neutral-900 underline underline-offset-2">
        {m.pending > 0 ? "Onayları gör" : "Aç"}
      </Link>
    </div>
  );
}
