import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { ModuleCard, type ModuleCardData } from "@/components/dashboard/module-card";

const META = {
  REVIEWS: { title: "Yorumlar", demo: false, href: "/app/gelen-kutusu" },
  SOCIAL: { title: "Sosyal medya", demo: true, href: "/app/ciraklik" },
  ADS: { title: "Reklam", demo: true, href: "/app/ciraklik" },
} as const;
const ORDER = ["REVIEWS", "SOCIAL", "ADS"] as const;

export default async function DashboardPage() {
  const session = await auth();
  const business = await db.business.findUnique({
    where: { userId: session!.user.id },
    include: { modules: true },
  });
  if (!business) redirect("/app/onboarding");

  const cards: ModuleCardData[] = await Promise.all(
    ORDER.map(async (type) => {
      const mod = business.modules.find((x) => x.type === type);
      const meta = META[type];
      if (!mod) {
        return { ...meta, level: 1, maxLevel: 4, pending: 0, lastActivity: null };
      }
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

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Merhaba, {business.name}</h1>
        <p className="mt-1 text-sm text-neutral-500">
          {totalPending > 0 ? `${totalPending} iş onayınızı bekliyor.` : "Bekleyen onay yok."}
        </p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {cards.map((c) => (
          <ModuleCard key={c.title} m={c} />
        ))}
      </div>
    </div>
  );
}
