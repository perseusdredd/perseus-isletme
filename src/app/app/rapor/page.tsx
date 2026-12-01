import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { generateWeeklyReport, type ReportStats } from "@/lib/agent/report";
import { markReportReviewedAction } from "@/lib/agent-actions";
import { Card, PageHead, StatCard } from "@/components/app/ui";

export const dynamic = "force-dynamic";

const day = (d: Date) => d.toLocaleDateString("tr-TR", { day: "2-digit", month: "long", timeZone: "UTC" });

function Stat({ label, value }: { label: string; value: string | number }) {
  return <StatCard label={label} value={value} />;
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
      <PageHead
        kicker={`${day(current.weekStart)} – ${day(end)}`}
        title="Haftalık rapor"
        sub={current.summary}
      />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Gelen mesaj" value={s.inbound} />
        <Stat label="Hazırlanan taslak" value={s.drafts} />
        <Stat label="Onaylanan" value={s.approved} />
        <Stat label="Reddedilen" value={s.rejected} />
        <Stat label="Otomatik giden" value={s.auto} />
        <Stat label="Düzenlenerek onaylanan" value={s.edited} />
        <Stat label="Hata" value={s.failed} />
        <Stat label="Ortalama puan" value={s.avgRating != null ? s.avgRating.toFixed(1) : "-"} />
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        <section className="card p-5">
          <h2 className="flex items-center gap-2 font-semibold tracking-[-0.02em]"><span className="h-2 w-2 rounded-full bg-ok" />Güçlü yönler</h2>
          {s.strengths.length ? (
            <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-soft">
              {s.strengths.map((x) => <li key={x}>{x}</li>)}
            </ul>
          ) : (
            <p className="mt-3 text-sm text-mute">Bu hafta için henüz yeterli veri yok.</p>
          )}
        </section>
        <section className="card p-5">
          <h2 className="flex items-center gap-2 font-semibold tracking-[-0.02em]"><span className="h-2 w-2 rounded-full bg-red" />Geliştirilecek yönler</h2>
          {s.weaknesses.length ? (
            <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-soft">
              {s.weaknesses.map((x) => <li key={x}>{x}</li>)}
            </ul>
          ) : (
            <p className="mt-3 text-sm text-mute">Belirgin bir sorun yok.</p>
          )}
        </section>
      </div>

      <Card title="Puan dağılımı" sub="Bu hafta gelen yorumların yıldızları.">
        <ul className="space-y-2">
          {(["5", "4", "3", "2", "1"] as const).map((k) => (
            <li key={k} className="flex items-center gap-2 text-sm">
              <span className="w-8 shrink-0 tabular-nums">{k} <span className="text-red">&#9733;</span></span>
              <span className="h-2.5 min-w-0 flex-1 overflow-hidden rounded-full bg-paper">
                <span className="block h-full rounded-full bg-bordo" style={{ width: `${(s.ratingCounts[k] / maxRating) * 100}%` }} />
              </span>
              <span className="w-6 shrink-0 text-right tabular-nums text-soft">{s.ratingCounts[k]}</span>
            </li>
          ))}
        </ul>
      </Card>

      {s.levelChanges.length > 0 && (
        <section className="card p-5">
          <h2 className="font-semibold tracking-[-0.02em]">Bu hafta seviye değişiklikleri</h2>
          <ul className="mt-2 space-y-1 text-sm">
            {s.levelChanges.map((c) => (
              <li key={c.at + c.module}>
                <b>{c.module}</b>: {c.from} &rarr; {c.to}. <span className="text-soft">{c.reason}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="card flex flex-wrap items-center gap-3 p-5">
        {current.reviewedAt ? (
          <p className="flex items-center gap-2 text-sm text-ok"><span className="h-2 w-2 rounded-full bg-ok" />Rapor denetlendi ({current.reviewedAt.toLocaleDateString("tr-TR")}).</p>
        ) : (
          <>
            <p className="min-w-0 flex-1 text-sm text-soft">
              Raporu okuduysanız denetlendi olarak işaretleyin. Seviye 4&apos;e geçiş için denetlenmiş rapor gerekir.
            </p>
            <form action={markReportReviewedAction}>
              <input type="hidden" name="reportId" value={current.id} />
              <button className="btn btn-primary">Denetledim</button>
            </form>
          </>
        )}
      </section>

      {older.length > 0 && (
        <section>
          <h2 className="font-semibold tracking-[-0.02em]">Önceki haftalar</h2>
          <ul className="mt-2 space-y-1 text-sm">
            {older.map((r) => (
              <li key={r.id} className="card px-4 py-3">
                <b>{day(r.weekStart)}</b> haftası: {r.summary} {r.reviewedAt ? "(denetlendi)" : ""}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
