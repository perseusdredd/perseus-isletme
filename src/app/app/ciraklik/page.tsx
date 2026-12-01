import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { moduleStatus } from "@/lib/agent/process";
import { acceptPromotionAction } from "@/lib/agent-actions";
import { LevelBar, PageHead } from "@/components/app/ui";
import {
  LEVEL_HINTS, MIN_PROMOTE, levelName, maxLevelFor, rates, type ModuleKind,
} from "@/lib/apprenticeship";

export const dynamic = "force-dynamic";

const META: Record<ModuleKind, { title: string; demo: boolean }> = {
  REVIEWS: { title: "Yorumlar", demo: false },
  SOCIAL: { title: "Sosyal medya", demo: true },
  ADS: { title: "Reklam", demo: true },
};
const ORDER: ModuleKind[] = ["REVIEWS", "SOCIAL", "ADS"];

const toSuffix = (n: number) => (n === 2 ? "'ye" : "'e");
const fmt = (d: Date) =>
  d.toLocaleString("tr-TR", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });

export default async function Page() {
  const session = await auth();
  const business = await db.business.findUnique({
    where: { userId: session!.user.id },
    include: { modules: { include: { events: { orderBy: { createdAt: "asc" } } } } },
  });
  if (!business) redirect("/app/onboarding");

  const cards = await Promise.all(
    ORDER.map(async (type) => {
      const mod = business.modules.find((m) => m.type === type);
      if (!mod) return { type, mod: null, status: null };
      return { type, mod, status: await moduleStatus(mod.id, business.id) };
    }),
  );

  return (
    <div className="space-y-6">
      <PageHead
        kicker="Çıraklık"
        title={<>Güveni siz verirsiniz, <span className="text-ink/40">çırak kazanır.</span></>}
        sub="Çırak her modülde Seviye 1 ile başlar. Onaylanan işler arttıkça yükselmeyi siz onaylarsınız; çok red veya hata olursa bir basamak kendiliğinden düşer."
      />

      <div className="grid gap-3 lg:grid-cols-3">
        {cards.map(({ type, mod, status }) => {
          const meta = META[type];
          const max = maxLevelFor(type);
          const r = status ? rates(status.outcomes) : null;
          return (
            <section key={type} className="card min-w-0 p-5">
              <div className="flex items-start justify-between gap-2">
                <h2 className="text-sm font-medium text-soft">{meta.title}</h2>
                {meta.demo && <span className="chip bg-paper text-soft">Yakında</span>}
              </div>
              {!mod ? (
                <p className="mt-3 text-sm text-soft">Modül henüz oluşturulmadı.</p>
              ) : (
                <>
                  <div className="mt-4 flex items-end gap-3">
                    <span className="h-display text-[72px] leading-[0.8] text-bordo">{mod.level}</span>
                    <span className="pb-1">
                      <span className="block text-xl font-semibold tracking-[-0.04em]">{levelName(mod.level)}</span>
                      <span className="meta">Seviye {mod.level}/4</span>
                    </span>
                  </div>
                  <p className="mt-3 text-sm text-soft">{LEVEL_HINTS[mod.level]}</p>

                  <div className="mt-4"><LevelBar level={mod.level} max={max} /></div>
                  {max < 4 && <p className="mt-1.5 text-xs text-soft">Bu modül en fazla Seviye {max} olabilir.</p>}

                  {r && (
                    <>
                    <div className="mt-4 grid grid-cols-3 gap-px overflow-hidden rounded-xl bg-line text-center">
                      {[["Onay", r.approved], ["Red", r.rejected], ["Hata", r.failed]].map(([k, v]) => (
                        <div key={k as string} className="bg-paper px-2 py-2.5">
                          <p className="text-lg font-semibold tabular-nums tracking-[-0.03em]">{v}</p>
                          <p className="text-[11px] text-soft">{k}</p>
                        </div>
                      ))}
                    </div>
                    <p className="mt-1.5 text-xs text-mute">Son {r.n} iş</p>
                    </>
                  )}

                  {status?.decision.kind === "promote" ? (
                    <form action={acceptPromotionAction} className="mt-4 rounded-2xl bg-ok-bg p-4 text-sm">
                      <p className="text-ok">{status.decision.reason}</p>
                      <input type="hidden" name="moduleId" value={mod.id} />
                      <button className="btn btn-primary mt-3">
                        Seviye {status.decision.toLevel}{toSuffix(status.decision.toLevel)} geçir
                      </button>
                    </form>
                  ) : (
                    status && <p className="mt-4 text-xs text-soft">{status.decision.reason}{mod.level < max && ` (Yükselme için en az ${MIN_PROMOTE} iş ve yüksek onay oranı gerekir.)`}</p>
                  )}

                  <h3 className="mt-6 text-sm font-semibold">Zaman çizelgesi</h3>
                  <ol className="mt-3 space-y-3 border-l border-line-2 pl-4">
                    {[...mod.events].reverse().map((e) => {
                      const up = e.toLevel > e.fromLevel;
                      return (
                        <li key={e.id} className="relative text-sm">
                          <span className={`absolute -left-[1.3rem] top-1 h-2.5 w-2.5 rounded-full ring-4 ring-white ${up ? "bg-ok" : "bg-red"}`} />
                          <p className="font-medium">
                            Seviye {e.fromLevel} &rarr; {e.toLevel} <span className="font-normal text-soft">({up ? "yükseldi" : "düştü"})</span>
                          </p>
                          <p className="text-xs text-mute">{fmt(e.createdAt)}</p>
                          <p className="text-soft">{e.reason}</p>
                        </li>
                      );
                    })}
                    <li className="relative text-sm">
                      <span className="absolute -left-[1.3rem] top-1 h-2.5 w-2.5 rounded-full bg-mute ring-4 ring-white" />
                      <p className="font-medium">Seviye 1 ile başladı</p>
                      <p className="text-xs text-mute">Her modül İzler seviyesinde başlar.</p>
                    </li>
                  </ol>
                </>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}
