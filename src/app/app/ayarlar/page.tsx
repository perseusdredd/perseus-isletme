import Link from "next/link";
import { getBusiness } from "@/app/api/inbox/session";
import { db } from "@/lib/db";
import { isLiveConfigured } from "@/lib/connectors/config";
import { connectWhatsapp, disconnectChannel, enableMockChannel, syncGoogleReviews } from "@/lib/channel-actions";

const messages: Record<string, string> = {
  bagli: "Kanal bağlandı.",
  "mock-acik": "Kanal mock modda açıldı, örnek bir mesaj gelen kutusuna düştü.",
  mock: "Uygulama anahtarları tanımlı değil; kanal mock modda çalışır.",
  kesildi: "Bağlantı kesildi.",
  iptal: "Yetkilendirme iptal edildi.",
  hata: "Bağlantı kurulamadı. Anahtarları ve yönlendirme adresini kontrol edin.",
  eksik: "Phone Number ID ve erişim anahtarı gerekli.",
  kullanimda: "Bu WhatsApp numarası başka bir işletmeye bağlı.",
  "konum-yok": "Hesap bağlandı ama Google işletme konumu bulunamadı.",
};

const btn = "inline-flex w-full items-center justify-center rounded-lg px-4 py-2 text-sm font-medium sm:w-auto";
const primary = `${btn} bg-indigo-600 text-white hover:bg-indigo-700`;
const ghost = `${btn} border border-neutral-300 bg-white text-neutral-800 hover:bg-neutral-50`;

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const b = await getBusiness();
  const channels = b ? await db.channel.findMany({ where: { businessId: b.id } }) : [];

  const defs = [
    { type: "INSTAGRAM" as const, slug: "instagram", title: "Instagram DM", desc: "Gelen direkt mesajlar. Yanıt, son mesajdan sonra 24 saat içinde gönderilebilir." },
    { type: "WHATSAPP" as const, slug: "whatsapp", title: "WhatsApp", desc: "WhatsApp Business (Cloud API) mesajları. Yanıt, müşterinin son mesajından sonra 24 saat içinde gönderilebilir." },
    { type: "GOOGLE" as const, slug: "google", title: "Google İşletme Profili", desc: "Google yorumlarını listeler ve yorumlara yanıt gönderir." },
  ];

  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <h1 className="text-2xl font-bold">Ayarlar</h1>
        <Link href="/app/onboarding" className="text-indigo-700 underline">İşletme bilgilerini düzenle</Link>
      </div>

      <section className="space-y-4">
        <h2 className="text-lg font-semibold">Kanalları bağla</h2>
        {sp.durum && messages[sp.durum] && sp.kanal && (
          <p role="status" className="rounded-lg bg-indigo-50 px-3 py-2 text-sm text-indigo-800">
            {messages[sp.durum]}
          </p>
        )}
        {sp.durum === "senkron" && (
          <p role="status" className="rounded-lg bg-indigo-50 px-3 py-2 text-sm text-indigo-800">
            {sp.adet ?? "0"} yeni yorum alındı.
          </p>
        )}
        <div className="grid gap-4 md:grid-cols-2">
          {defs.map((d) => {
            const ch = channels.find((c) => c.type === d.type);
            const live = d.type === "WHATSAPP" ? true : isLiveConfigured(d.type);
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
                    {connected ? "Bağlı" : "Bağlı değil"}
                  </span>
                </div>
                <p className="text-sm text-neutral-600">{d.desc}</p>
                {connected && ch?.accountName && (
                  <p className="break-words text-sm text-neutral-700">Hesap: {ch.accountName}</p>
                )}
                {!live && (
                  <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">
                    Mock modda: API anahtarları tanımlı değil, gerçek hesaba bağlanılmaz.
                    {mockOn && " Demo kanal açık."}
                  </p>
                )}
                <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                  {d.type === "WHATSAPP" && !connected && (
                    <form action={connectWhatsapp} className="w-full space-y-2">
                      <input name="phoneNumberId" inputMode="numeric" placeholder="Phone Number ID" required className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm" />
                      <input name="accessToken" type="password" autoComplete="off" placeholder="Kalıcı erişim anahtarı" required className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm" />
                      <button className={primary}>WhatsApp numarasını bağla</button>
                    </form>
                  )}
                  {d.type !== "WHATSAPP" && live && !connected && (
                    <a href={`/api/connect/${d.slug}/start`} className={primary}>
                      {d.title} hesabını bağla
                    </a>
                  )}
                  {d.type !== "WHATSAPP" && !live && !mockOn && (
                    <form action={enableMockChannel}>
                      <input type="hidden" name="type" value={d.type} />
                      <button className={`${primary} sm:w-auto`}>Mock modda aç</button>
                    </form>
                  )}
                  {d.type === "GOOGLE" && connected && (
                    <form action={syncGoogleReviews}>
                      <button className={ghost}>Yorumları şimdi çek</button>
                    </form>
                  )}
                  {(connected || mockOn) && (
                    <form action={disconnectChannel}>
                      <input type="hidden" name="type" value={d.type} />
                      <button className={ghost}>{connected ? "Bağlantıyı kes" : "Kapat"}</button>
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
