import { db } from "@/lib/db";

export type ReportStats = {
  inbound: number;
  drafts: number;
  approved: number;
  edited: number;
  rejected: number;
  auto: number;
  failed: number;
  pending: number;
  avgRating: number | null;
  ratingCounts: Record<"1" | "2" | "3" | "4" | "5", number>;
  approvalRate: number | null;
  levelChanges: { module: string; from: number; to: number; reason: string; at: string }[];
  strengths: string[];
  weaknesses: string[];
};

/** Haftanin basi: Pazartesi 00:00 (UTC). */
export function weekStartOf(d: Date): Date {
  const x = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  const day = (x.getUTCDay() + 6) % 7; // Pzt=0
  x.setUTCDate(x.getUTCDate() - day);
  return x;
}

const MODULE_TR = { REVIEWS: "Yorumlar", SOCIAL: "Sosyal medya", ADS: "Reklam" } as const;

/** Saf yorumlama: sayilardan guclu/zayif yonler cikarir. */
export function interpret(s: Omit<ReportStats, "strengths" | "weaknesses">) {
  const strengths: string[] = [];
  const weaknesses: string[] = [];
  const pct = (x: number) => `%${Math.round(x * 100)}`;
  const decided = s.approved + s.rejected;

  if (s.avgRating != null && s.avgRating >= 4.3) strengths.push(`Ortalama puan yüksek: ${s.avgRating.toFixed(1)} / 5.`);
  if (s.avgRating != null && s.avgRating < 3.5) weaknesses.push(`Ortalama puan düşük: ${s.avgRating.toFixed(1)} / 5. Olumsuz yorumlara hızlı ve çözüm odaklı dönün.`);
  const low = s.ratingCounts["1"] + s.ratingCounts["2"];
  if (low > 0) weaknesses.push(`${low} adet 1-2 yıldızlı yorum var. Her biri için çözüm teklif eden bir yanıt verin.`);
  if (s.approvalRate != null && decided >= 3 && s.approvalRate >= 0.8)
    strengths.push(`Ajanın taslakları ${pct(s.approvalRate)} oranında onaylandı.`);
  if (s.approvalRate != null && decided >= 3 && s.approvalRate < 0.5)
    weaknesses.push(`Taslakların yalnızca ${pct(s.approvalRate)} kadarı onaylandı. İşletme tonunu ve açıklamasını ayarlarda güncelleyin.`);
  if (s.approved >= 3 && s.edited / s.approved >= 0.5)
    weaknesses.push(`Onaylanan taslakların ${pct(s.edited / s.approved)} kadarını düzenlediniz; ajan tonu tam tutturamıyor.`);
  if (s.auto > 0 && s.failed === 0) strengths.push(`${s.auto} yanıt kurala göre otomatik gönderildi, hata olmadı.`);
  if (s.failed > 0) weaknesses.push(`${s.failed} gönderim hata verdi. Bağlantı ayarlarını kontrol edin.`);
  if (s.pending > 0) weaknesses.push(`${s.pending} taslak hâlâ onayınızı bekliyor.`);
  if (s.inbound > 0 && s.drafts === s.inbound) strengths.push("Gelen tüm mesajlar için taslak hazırlandı.");
  for (const c of s.levelChanges)
    (c.to < c.from ? weaknesses : strengths).push(`${c.module}: seviye ${c.from} -> ${c.to}.`);

  if (s.inbound === 0) weaknesses.push("Bu hafta gelen mesaj yok.");
  return { strengths, weaknesses };
}

export function summarize(s: ReportStats): string {
  const parts = [`${s.inbound} gelen mesaj`, `${s.drafts} taslak`];
  if (s.approved) parts.push(`${s.approved} onay`);
  if (s.rejected) parts.push(`${s.rejected} red`);
  if (s.auto) parts.push(`${s.auto} otomatik`);
  if (s.failed) parts.push(`${s.failed} hata`);
  return parts.join(", ") + ".";
}

export async function computeStats(businessId: string, from: Date, to: Date): Promise<ReportStats> {
  const [inboundMsgs, tasks, events] = await Promise.all([
    db.message.findMany({
      where: { direction: "INBOUND", createdAt: { gte: from, lt: to }, conversation: { businessId } },
      select: { rating: true },
    }),
    db.agentTask.findMany({
      where: { businessId, createdAt: { gte: from, lt: to } },
      include: { approval: true },
    }),
    db.levelEvent.findMany({
      where: { createdAt: { gte: from, lt: to }, module: { businessId } },
      include: { module: true },
      orderBy: { createdAt: "asc" },
    }),
  ]);

  const ratingCounts = { "1": 0, "2": 0, "3": 0, "4": 0, "5": 0 };
  let sum = 0, n = 0;
  for (const m of inboundMsgs) {
    if (m.rating && m.rating >= 1 && m.rating <= 5) {
      ratingCounts[String(m.rating) as keyof typeof ratingCounts]++;
      sum += m.rating;
      n++;
    }
  }

  let approved = 0, edited = 0, rejected = 0, auto = 0, failed = 0, pending = 0;
  for (const t of tasks) {
    if (t.status === "FAILED") failed++;
    else if (t.approval?.status === "REJECTED") rejected++;
    else if (t.approval?.status === "APPROVED") {
      approved++;
      if (t.approval.editedBody) edited++;
    } else if (t.status === "DONE") auto++;
    else pending++;
  }
  const decided = approved + rejected;
  const base = {
    inbound: inboundMsgs.length,
    drafts: tasks.length,
    approved, edited, rejected, auto, failed, pending,
    avgRating: n ? sum / n : null,
    ratingCounts,
    approvalRate: decided ? approved / decided : null,
    levelChanges: events.map((e) => ({
      module: MODULE_TR[e.module.type as keyof typeof MODULE_TR],
      from: e.fromLevel, to: e.toLevel, reason: e.reason, at: e.createdAt.toISOString(),
    })),
  };
  return { ...base, ...interpret(base) };
}

/** Bu haftanin raporunu (yoksa) olusturur, varsa sayilari gunceller; denetlenme durumunu korur. */
export async function generateWeeklyReport(businessId: string, ref = new Date()) {
  const weekStart = weekStartOf(ref);
  const end = new Date(weekStart.getTime() + 7 * 86400_000);
  const stats = await computeStats(businessId, weekStart, end);
  const json = JSON.parse(JSON.stringify(stats));
  return db.weeklyReport.upsert({
    where: { businessId_weekStart: { businessId, weekStart } },
    create: { businessId, weekStart, summary: summarize(stats), stats: json },
    update: { summary: summarize(stats), stats: json },
  });
}
