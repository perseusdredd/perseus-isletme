import Link from "next/link";
import { getBusiness } from "@/app/api/inbox/session";
import { db } from "@/lib/db";
import { isLiveConfigured } from "@/lib/connectors/config";
import { disconnectChannel, enableMockChannel, syncGoogleReviews } from "@/lib/channel-actions";

const messages: Record<string, string> = {
  bagli: "Kanal baglandi.",
  "mock-acik": "Kanal mock modda acildi, ornek bir mesaj gelen kutusuna dustu.",
  mock: "Uygulama anahtarlari tanimli degil; kanal mock modda calisir.",
  kesildi: "Baglanti kesildi.",
  iptal: "Yetkilendirme iptal edildi.",
  hata: "Baglanti kurulamadi. Anahtarlari ve yonlendirme adresini kontrol edin.",
  "konum-yok": "Hesap baglandi ama Google isletme konumu bulunamadi.",
};

const btn = "inline-flex w-full items-center justify-center rounded-lg px-4 py-2 text-sm font-medium sm:w-auto";
const primary = `${btn} bg-indigo-600 text-white hover:bg-indigo-700`;
const ghost = `${btn} border border-neutral-300 bg-white text-neutral-800 hover:bg-neutral-50`;

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const b = await getBusiness();
  const channels = b ? await db.channel.findMany({ where: { businessId: b.id } }) : [];

  const defs = [
    { type: "INSTAGRAM" as const, slug: "instagram", title: "Instagram DM", desc: "Gelen direkt mesajlar. Yanit, son mesajdan sonra 24 saat icinde gonderilebilir." },
    { type: "GOOGLE" as const, slug: "google", title: "Google Isletme Profili", desc: "Google yorumlarini listeler ve yorumlara yanit gonderir." },
  ];

  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <h1 className="text-2xl font-bold">Ayarlar</h1>
        <Link href="/app/onboarding" className="text-indigo-700 underline">Isletme bilgilerini duzenle</Link>
      </div>

      <section className="space-y-4">
        <h2 className="text-lg font-semibold">Kanallari bagla</h2>
        {sp.durum && messages[sp.durum] && sp.kanal && (
          <p role="status" className="rounded-lg bg-indigo-50 px-3 py-2 text-sm text-indigo-800">
            {messages[sp.durum]}
          </p>
        )}
        {sp.durum === "senkron" && (
          <p role="status" className="rounded-lg bg-indigo-50 px-3 py-2 text-sm text-indigo-800">
            {sp.adet ?? "0"} yeni yorum alindi.
          </p>
        )}
        <div className="grid gap-4 md:grid-cols-2">
          {defs.map((d) => {
            const ch = channels.find((c) => c.type === d.type);
            const live = isLiveConfigured(d.type);
            const connected = Boolean(ch?.active && ch.accessToken);
            const mockOn = Boolean(ch?.active && !ch.accessToken);
            return (
              <div key={d.type} className="min-w-0 space-y-3 rounded-xl border border-neutral-200 bg-white p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-semibold">{d.title}</h3>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                      connected ? "bg-green-100 text-green-800" : "bg-neutral-100 text-neutral-600"
                    }`}
                  >
                    {connected ? "Bagli" : "Bagli degil"}
                  </span>
                </div>
                <p className="text-sm text-neutral-600">{d.desc}</p>
                {connected && ch?.accountName && (
                  <p className="break-words text-sm text-neutral-700">Hesap: {ch.accountName}</p>
                )}
                {!live && (
                  <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">
                    Mock modda: API anahtarlari tanimli degil, gercek hesaba baglanilmaz.
                    {mockOn && " Demo kanal acik."}
                  </p>
                )}
                <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                  {live && !connected && (
                    <a href={`/api/connect/${d.slug}/start`} className={primary}>
                      {d.title} hesabini bagla
                    </a>
                  )}
                  {!live && !mockOn && (
                    <form action={enableMockChannel}>
                      <input type="hidden" name="type" value={d.type} />
                      <button className={`${primary} sm:w-auto`}>Mock modda ac</button>
                    </form>
                  )}
                  {d.type === "GOOGLE" && connected && (
                    <form action={syncGoogleReviews}>
                      <button className={ghost}>Yorumlari simdi cek</button>
                    </form>
                  )}
                  {(connected || mockOn) && (
                    <form action={disconnectChannel}>
                      <input type="hidden" name="type" value={d.type} />
                      <button className={ghost}>{connected ? "Baglantiyi kes" : "Kapat"}</button>
                    </form>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
