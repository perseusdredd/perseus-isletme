import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { generateWeeklyReport, type ReportStats } from "@/lib/agent/report";
import { markReportReviewedAction } from "@/lib/agent-actions";

export const dynamic = "force-dynamic";

const day = (d: Date) => d.toLocaleDateString("tr-TR", { day: "2-digit", month: "long", timeZone: "UTC" });

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-lg border border-neutral-200 bg-white p-3">
      <p className="text-2xl font-bold">{value}</p>
      <p className="text-xs text-neutral-600">{label}</p>
    </div>
  );
}

export default async function Page() {
  const session = await auth();
  const business = await db.business.findUnique({ where: { userId: session!.user.id } });
  if (!business) redirect("/app/onboarding");

  const current = await generateWeeklyReport(business.id);
  const s = current.stats as unknown as ReportStats;
  const end = new Date(current.weekStart.getTime() + 6 * 86400_000);
  const older = await db.weeklyReport.findMany({
    where: { businessId: business.id, id: { not: current.id } },
    orderBy: { weekStart: "desc" },
    take: 5,
  });
  const maxRating = Math.max(1, ...Object.values(s.ratingCounts));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Haftalik Rapor</h1>
        <p className="mt-1 text-sm text-neutral-600">
          {day(current.weekStart)} - {day(end)} &middot; {current.summary}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Gelen mesaj" value={s.inbound} />
        <Stat label="Hazirlanan taslak" value={s.drafts} />
        <Stat label="Onaylanan" value={s.approved} />
        <Stat label="Reddedilen" value={s.rejected} />
        <Stat label="Otomatik giden" value={s.auto} />
        <Stat label="Duzenlenerek onaylanan" value={s.edited} />
        <Stat label="Hata" value={s.failed} />
        <Stat label="Ortalama puan" value={s.avgRating != null ? s.avgRating.toFixed(1) : "-"} />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <section className="rounded-lg border border-green-200 bg-green-50 p-4">
          <h2 className="font-semibold text-green-900">Guclu yonler</h2>
          {s.strengths.length ? (
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-green-900">
              {s.strengths.map((x) => <li key={x}>{x}</li>)}
            </ul>
          ) : (
            <p className="mt-2 text-sm text-green-900/70">Bu hafta icin henuz yeterli veri yok.</p>
          )}
        </section>
        <section className="rounded-lg border border-amber-200 bg-amber-50 p-4">
          <h2 className="font-semibold text-amber-900">Zayif yonler</h2>
          {s.weaknesses.length ? (
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-amber-900">
              {s.weaknesses.map((x) => <li key={x}>{x}</li>)}
            </ul>
          ) : (
            <p className="mt-2 text-sm text-amber-900/70">Belirgin bir sorun yok.</p>
          )}
        </section>
      </div>

      <section className="rounded-lg border border-neutral-200 bg-white p-4">
        <h2 className="font-semibold">Puan dagilimi</h2>
        <ul className="mt-3 space-y-1.5">
          {(["5", "4", "3", "2", "1"] as const).map((k) => (
            <li key={k} className="flex items-center gap-2 text-sm">
              <span className="w-8 shrink-0">{k} &#9733;</span>
              <span className="h-3 min-w-0 flex-1 overflow-hidden rounded bg-neutral-100">
                <span className="block h-full bg-indigo-600" style={{ width: `${(s.ratingCounts[k] / maxRating) * 100}%` }} />
              </span>
              <span className="w-6 shrink-0 text-right">{s.ratingCounts[k]}</span>
            </li>
          ))}
        </ul>
      </section>

      {s.levelChanges.length > 0 && (
        <section className="rounded-lg border border-neutral-200 bg-white p-4">
          <h2 className="font-semibold">Bu hafta seviye degisiklikleri</h2>
          <ul className="mt-2 space-y-1 text-sm">
            {s.levelChanges.map((c) => (
              <li key={c.at + c.module}>
                <b>{c.module}</b>: {c.from} &rarr; {c.to}. <span className="text-neutral-600">{c.reason}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="flex flex-wrap items-center gap-3 rounded-lg border border-neutral-200 bg-white p-4">
        {current.reviewedAt ? (
          <p className="text-sm text-green-800">Rapor denetlendi ({current.reviewedAt.toLocaleDateString("tr-TR")}).</p>
        ) : (
          <>
            <p className="min-w-0 flex-1 text-sm text-neutral-700">
              Raporu okuduysaniz denetlendi olarak isaretleyin. Seviye 4&apos;e gecis icin denetlenmis rapor gerekir.
            </p>
            <form action={markReportReviewedAction}>
              <input type="hidden" name="reportId" value={current.id} />
              <button className="rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white">Denetledim</button>
            </form>
          </>
        )}
      </section>

      {older.length > 0 && (
        <section>
          <h2 className="font-semibold">Onceki haftalar</h2>
          <ul className="mt-2 space-y-1 text-sm">
            {older.map((r) => (
              <li key={r.id} className="rounded-md border border-neutral-200 bg-white px-3 py-2">
                <b>{day(r.weekStart)}</b> haftasi: {r.summary} {r.reviewedAt ? "(denetlendi)" : ""}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
