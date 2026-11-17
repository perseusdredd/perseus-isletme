import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { moduleStatus } from "@/lib/agent/process";
import { acceptPromotionAction } from "@/lib/agent-actions";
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
      <div>
        <h1 className="text-2xl font-bold">Çıraklık</h1>
        <p className="mt-1 text-sm text-neutral-600">
          Ajan her modulde Seviye 1 ile baslar. Onaylanan isler arttikca yukselmeyi siz onaylarsiniz; cok red veya hata olursa bir basamak otomatik duser.
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        {cards.map(({ type, mod, status }) => {
          const meta = META[type];
          const max = maxLevelFor(type);
          const r = status ? rates(status.outcomes) : null;
          return (
            <section key={type} className="min-w-0 rounded-lg border border-neutral-200 bg-white p-4">
              <div className="flex items-start justify-between gap-2">
                <h2 className="text-lg font-semibold">{meta.title}</h2>
                {meta.demo && <span className="rounded bg-neutral-100 px-2 py-0.5 text-xs text-neutral-600">Demo</span>}
              </div>
              {!mod ? (
                <p className="mt-3 text-sm text-neutral-500">Modül henüz oluşturulmadı.</p>
              ) : (
                <>
                  <p className="mt-2 text-3xl font-bold text-indigo-700">
                    Seviye {mod.level}
                    <span className="ml-2 text-base font-medium text-neutral-600">{levelName(mod.level)}</span>
                  </p>
                  <p className="text-sm text-neutral-600">{LEVEL_HINTS[mod.level]}</p>

                  <ol className="mt-3 flex gap-1" aria-label="Seviye çubuğu">
                    {[1, 2, 3, 4].map((l) => (
                      <li
                        key={l}
                        title={l > max ? "Bu modülde kapalı" : levelName(l)}
                        className={`h-2 flex-1 rounded-full ${l > max ? "bg-neutral-100" : l <= mod.level ? "bg-indigo-600" : "bg-neutral-200"}`}
                      />
                    ))}
                  </ol>
                  {max < 4 && <p className="mt-1 text-xs text-neutral-500">Bu modül en fazla Seviye {max} olabilir.</p>}

                  {r && (
                    <p className="mt-3 text-sm text-neutral-700">
                      Son {r.n} iş: <b>{r.approved}</b> onay, <b>{r.rejected}</b> red, <b>{r.failed}</b> hata
                    </p>
                  )}

                  {status?.decision.kind === "promote" ? (
                    <form action={acceptPromotionAction} className="mt-3 rounded-md border border-green-200 bg-green-50 p-3 text-sm">
                      <p className="text-green-900">{status.decision.reason}</p>
                      <input type="hidden" name="moduleId" value={mod.id} />
                      <button className="mt-2 rounded-md bg-green-700 px-3 py-1.5 font-medium text-white">
                        Seviye {status.decision.toLevel} &apos;e gecir
                      </button>
                    </form>
                  ) : (
                    status && <p className="mt-3 text-xs text-neutral-500">{status.decision.reason}{mod.level < max && ` (Yükselme için en az ${MIN_PROMOTE} iş ve yüksek onay oranı gerekir.)`}</p>
                  )}

                  <h3 className="mt-4 text-sm font-semibold">Zaman çizelgesi</h3>
                  <ol className="mt-2 space-y-3 border-l-2 border-neutral-200 pl-4">
                    {[...mod.events].reverse().map((e) => {
                      const up = e.toLevel > e.fromLevel;
                      return (
                        <li key={e.id} className="relative text-sm">
                          <span className={`absolute -left-[1.4rem] top-1 h-3 w-3 rounded-full ${up ? "bg-green-600" : "bg-red-500"}`} />
                          <p className="font-medium">
                            Seviye {e.fromLevel} &rarr; {e.toLevel} <span className="font-normal text-neutral-500">({up ? "yükseldi" : "düştü"})</span>
                          </p>
                          <p className="text-xs text-neutral-500">{fmt(e.createdAt)}</p>
                          <p className="text-neutral-700">{e.reason}</p>
                        </li>
                      );
                    })}
                    <li className="relative text-sm">
                      <span className="absolute -left-[1.4rem] top-1 h-3 w-3 rounded-full bg-neutral-400" />
                      <p className="font-medium">Seviye 1 ile başladı</p>
                      <p className="text-xs text-neutral-500">Her modül İzler seviyesinde başlar.</p>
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
