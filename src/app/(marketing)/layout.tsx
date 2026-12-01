import type { Metadata } from "next";
import { SiteHeader, SiteFooter } from "@/components/marketing/chrome";
import { RevealRoot } from "@/components/marketing/motion";

export const metadata: Metadata = {
  title: "Perseus | Esnafın yapay zekâ çırağı",
  description:
    "Yorumlarınıza, mesajlarınıza ve sosyal medyanıza bakan yapay zekâ çırağı. Önce izler, sonra hazırlar, güvendikçe yapar.",
};

export default function MarketingLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="bg-paper">
      <SiteHeader />
      <main>{children}</main>
      <SiteFooter />
      <RevealRoot />
    </div>
  );
}
