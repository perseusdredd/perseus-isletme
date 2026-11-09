import { redirect } from "next/navigation";
import { getBusiness } from "@/app/api/inbox/session";
import { InboxClient } from "./inbox-client";

export default async function Page() {
  const business = await getBusiness();
  if (!business) redirect("/app/onboarding");
  return (
    <div className="space-y-3">
      <h1 className="text-2xl font-bold">Gelen Kutusu</h1>
      <InboxClient />
    </div>
  );
}
