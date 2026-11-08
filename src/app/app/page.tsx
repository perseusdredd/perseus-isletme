import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { db } from "@/lib/db";

const names = { REVIEWS: "Yorumlar", SOCIAL: "Sosyal medya", ADS: "Reklam" } as const;
const levels = ["", "Izler", "Hazirlar", "Yapar", "Yurutur"];

export default async function Dashboard() {
  const session = await auth();
  const business = await db.business.findUnique({
    where: { userId: session!.user.id },
    include: { modules: true },
  });
  if (!business) redirect("/app/onboarding");
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Merhaba, {business.name}</h1>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {business.modules.map((m) => (
          <div key={m.id} className="rounded-xl bg-white p-4 ring-1 ring-neutral-200">
            <div className="text-sm text-neutral-500">{names[m.type]}</div>
            <div className="mt-1 text-xl font-semibold">Seviye {m.level}: {levels[m.level]}</div>
            {m.type !== "REVIEWS" && <div className="mt-1 text-xs text-neutral-500">Demo modul</div>}
          </div>
        ))}
      </div>
    </div>
  );
}
