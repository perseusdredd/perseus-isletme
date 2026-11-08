import { auth } from "@/auth";
import { db } from "@/lib/db";
import { BusinessForm } from "@/components/forms";

export default async function Page() {
  const session = await auth();
  const b = await db.business.findUnique({ where: { userId: session!.user.id } });
  return (
    <div className="mx-auto max-w-xl space-y-4">
      <h1 className="text-2xl font-bold">Isletmeni tanit</h1>
      <p className="text-neutral-600">Ajan yanitlarini bu bilgilere gore yazar.</p>
      <div className="rounded-xl bg-white p-4 ring-1 ring-neutral-200 sm:p-6">
        <BusinessForm v={b ?? {}} />
      </div>
    </div>
  );
}
