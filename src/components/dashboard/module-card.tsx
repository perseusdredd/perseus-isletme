import Link from "next/link";
import { LevelBar } from "@/components/app/ui";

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
    <Link href={m.href} className="card group flex flex-col transition-shadow hover:shadow-[0_0_0_1px_var(--line-2)]">
      <div className="flex-1 p-5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-medium text-soft">{m.title}</h2>
          {m.demo ? (
            <span className="chip bg-paper text-soft">Yakında</span>
          ) : m.pending > 0 ? (
            <span className="chip bg-red text-white">{m.pending} onay</span>
          ) : null}
        </div>
        <p className="mt-3 text-[22px] font-semibold tracking-[-0.04em]">
          Seviye {m.level} · {LEVELS[m.level]}
        </p>
        <div className="mt-3"><LevelBar level={m.level} max={m.maxLevel} /></div>
      </div>
      <div className="card-foot flex items-center justify-between gap-3 px-5 py-3 text-xs">
        {m.lastActivity ? (
          <span className="min-w-0 truncate text-soft">{m.lastActivity.text}</span>
        ) : (
          <span className="text-mute">Henüz bir iş yok</span>
        )}
        <span className="shrink-0 text-mute">{m.lastActivity ? ago(m.lastActivity.at) : ""}</span>
      </div>
    </Link>
  );
}
