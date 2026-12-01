import { redirect } from "next/navigation";
import { getBusiness } from "@/app/api/inbox/session";
import { InboxClient } from "./inbox-client";

export default async function Page() {
  const business = await getBusiness();
  if (!business) redirect("/app/onboarding");
  return <InboxClient />;
}
