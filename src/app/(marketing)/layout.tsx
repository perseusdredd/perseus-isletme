import type { Metadata } from "next";
import { Fraunces } from "next/font/google";
import { SiteHeader, SiteFooter } from "@/components/marketing/chrome";

const display = Fraunces({ variable: "--font-display", subsets: ["latin", "latin-ext"] });

export const metadata: Metadata = {
  title: "Perseus | Esnafın yapay zeka çırağı",
  description:
    "Yorumlarınıza, sosyal medyanıza ve reklamlarınıza bakan yapay zeka çırağı. Önce izler, sonra hazırlar, güvendikçe yapar.",
};

export default function MarketingLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={`${display.variable} mk-root`}>
      <SiteHeader />
      <main>{children}</main>
      <SiteFooter />
    </div>
  );
}
