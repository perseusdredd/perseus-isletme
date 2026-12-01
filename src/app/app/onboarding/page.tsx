import { auth } from "@/auth";
import { db } from "@/lib/db";
import { BusinessForm } from "@/components/forms";
import { PageHead } from "@/components/app/ui";

export default async function Page() {
  const session = await auth();
  const b = await db.business.findUnique({ where: { userId: session!.user.id } });
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <PageHead
        kicker={b ? "İşletme bilgileri" : "Kurulum · 1/1"}
        title={b ? "İşletmenizi güncelleyin" : <>Çırağa <span className="text-ink/40">dükkânı tanıtın.</span></>}
        sub="Çırak cevaplarını bu bilgilere ve seçtiğiniz tona göre yazar."
      />
      <div className="card p-5 sm:p-7">
        <BusinessForm v={b ?? {}} />
      </div>
    </div>
  );
}
