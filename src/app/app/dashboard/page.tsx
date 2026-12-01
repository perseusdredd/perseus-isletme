import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { ModuleCard, type ModuleCardData } from "@/components/dashboard/module-card";
import { Card, Chevron, PageHead, StatCard } from "@/components/app/ui";

const META = {
  REVIEWS: { title: "Yorumlar ve mesajlar", demo: false, href: "/app/gelen-kutusu" },
  SOCIAL: { title: "Sosyal medya", demo: true, href: "/app/ciraklik" },
  ADS: { title: "Reklam", demo: true, href: "/app/ciraklik" },
} as const;
const ORDER = ["REVIEWS", "SOCIAL", "ADS"] as const;
const WEEK = 7 * 86400_000;

function greeting() {
  const h = Number(new Date().toLocaleString("en-GB", { hour: "2-digit", hour12: false, timeZone: "Europe/Istanbul" }));
  return h < 6 ? "İyi geceler" : h < 12 ? "Günaydın" : h < 18 ? "İyi günler" : "İyi akşamlar";
}

export default async function DashboardPage() {
  const session = await auth();
  const business = await db.business.findUnique({
    where: { userId: session!.user.id },
    include: { modules: true, channels: { where: { active: true }, select: { type: true } } },
  });
  if (!business) redirect("/app/onboarding");

  const since = new Date(Date.now() - WEEK);
  const prev = new Date(Date.now() - 2 * WEEK);
  const inWeek = { conversation: { businessId: business.id }, direction: "INBOUND" as const };
  const [inbound, inboundPrev, rated, approvedWeek] = await Promise.all([
    db.message.count({ where: { ...inWeek, createdAt: { gte: since } } }),
    db.message.count({ where: { ...inWeek, createdAt: { gte: prev, lt: since } } }),
    db.message.aggregate({ where: { ...inWeek, createdAt: { gte: since }, rating: { not: null } }, _avg: { rating: true }, _count: { rating: true } }),
    db.approval.count({ where: { status: "APPROVED", decidedAt: { gte: since }, task: { businessId: business.id } } }),
  ]);

  const cards: ModuleCardData[] = await Promise.all(
    ORDER.map(async (type) => {
      const mod = business.modules.find((x) => x.type === type);
      const meta = META[type];
      if (!mod) return { ...meta, level: 1, maxLevel: 4, pending: 0, lastActivity: null };
      const [pending, last] = await Promise.all([
        db.approval.count({ where: { status: "PENDING", task: { moduleId: mod.id } } }),
        db.agentTask.findFirst({ where: { moduleId: mod.id }, orderBy: { createdAt: "desc" } }),
      ]);
      return {
        ...meta,
        level: mod.level,
        maxLevel: mod.maxLevel,
        pending,
        lastActivity: last ? { text: last.note ?? last.draft ?? "Yeni görev", at: last.createdAt } : null,
      };
    }),
  );

  const totalPending = cards.reduce((s, c) => s + c.pending, 0);
  const diff = inbound - inboundPrev;
  const noChannel = business.channels.length === 0;

  const quick = [
    { href: "/app/gelen-kutusu", t: "Bekleyen taslakları gözden geçir", d: totalPending > 0 ? `${totalPending} taslak onayınızı bekliyor.` : "Şu an bekleyen taslak yok." },
    { href: "/app/ayarlar", t: noChannel ? "İlk kanalınızı bağlayın" : "Kanalları yönet", d: "Instagram, WhatsApp ve Google İşletme Profili." },
    { href: "/app/rapor", t: "Haftalık raporu oku", d: "Çırağın bu hafta ne yaptığını görün." },
    { href: "/app/onboarding", t: "İşletme bilgilerini güncelle", d: "Çırak cevaplarını bu bilgilere göre yazar." },
  ];

  return (
    <div className="space-y-6">
      <PageHead
        kicker="Bugün"
        title={<>{greeting()}, <span className="text-ink/40">{business.name}</span></>}
        sub={totalPending > 0 ? `${totalPending} iş onayınızı bekliyor. Çırak taslakları hazırladı.` : "Bekleyen onay yok. Çırak gelen kutusunu izliyor."}
        actions={totalPending > 0 ? <Link href="/app/gelen-kutusu" className="btn btn-primary">Taslakları gör</Link> : null}
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Bekleyen onay" value={totalPending} tone={totalPending > 0 ? "red" : undefined} href="/app/gelen-kutusu"
          foot={<><span>{totalPending > 0 ? "Gelen kutusunda" : "Hepsi tamam"}</span><Chevron /></>} />
        <StatCard label="Bu hafta gelen" value={inbound}
          foot={<span>{diff === 0 ? "Geçen haftayla aynı" : `Geçen haftaya göre ${diff > 0 ? "+" : ""}${diff}`}</span>} />
        <StatCard label="Bu hafta onaylanan" value={approvedWeek} foot={<span>Sizin onayınızla giden</span>} />
        <StatCard label="Ortalama puan" value={rated._avg.rating != null ? rated._avg.rating.toFixed(1) : "–"}
          foot={<span>{rated._count.rating > 0 ? `${rated._count.rating} puanlı yorum` : "Bu hafta puanlı yorum yok"}</span>} />
      </div>

      <div className="grid gap-3 md:grid-cols-3">
        {cards.map((c) => <ModuleCard key={c.title} m={c} />)}
      </div>

      <div className="grid gap-3 lg:grid-cols-[1.4fr_1fr]">
        <Card title="Hızlı işler" sub="Sık kullanılan yerlere kısayollar.">
          <ul className="-mx-2 -my-1">
            {quick.map((q) => (
              <li key={q.href}>
                <Link href={q.href} className="flex items-center gap-3 rounded-xl px-2 py-2.5 hover:bg-paper">
                  <span className="min-w-0 flex-1">
                    <span className="block text-[15px] font-medium tracking-[-0.01em]">{q.t}</span>
                    <span className="block truncate text-sm text-soft">{q.d}</span>
                  </span>
                  <Chevron />
                </Link>
              </li>
            ))}
          </ul>
        </Card>
        <section className="leather relative overflow-hidden rounded-[18px] p-6 text-white">
          <div aria-hidden className="absolute inset-0 bg-gradient-to-br from-black/0 to-black/50" />
          <div className="relative flex h-full flex-col">
            <p className="meta !text-white/55">Çıraklık nasıl ilerler?</p>
            <p className="mt-3 text-2xl font-semibold tracking-[-0.04em]">Onayladıkça güven artar, çırak bir basamak çıkar.</p>
            <p className="mt-3 flex-1 text-sm text-white/70">En az 10 iş ve yüksek onay oranı gerekir. Sık reddederseniz bir basamak iner.</p>
            <Link href="/app/ciraklik" className="btn mt-5 w-fit bg-white text-ink hover:bg-paper">Seviyeleri gör</Link>
          </div>
        </section>
      </div>
    </div>
  );
}
