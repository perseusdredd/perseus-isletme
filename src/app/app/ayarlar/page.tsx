import Link from "next/link";
import { getBusiness } from "@/app/api/inbox/session";
import { db } from "@/lib/db";
import { isLiveConfigured } from "@/lib/connectors/config";
import { Notice, PageHead } from "@/components/app/ui";
import { connectWhatsapp, disconnectChannel, enableMockChannel, syncGoogleReviews } from "@/lib/channel-actions";

const messages: Record<string, string> = {
  bagli: "Kanal bağlandı.",
  "mock-acik": "Kanal deneme modunda açıldı, örnek bir mesaj gelen kutusuna düştü.",
  mock: "Bu kanal henüz canlı bağlantıya açık değil; deneme modunda çalışır.",
  kesildi: "Bağlantı kesildi.",
  iptal: "Yetkilendirme iptal edildi.",
  hata: "Bağlantı kurulamadı. Anahtarları ve yönlendirme adresini kontrol edin.",
  eksik: "Telefon numarası kimliği ve erişim anahtarı gerekli.",
  kullanimda: "Bu WhatsApp numarası başka bir işletmeye bağlı.",
  "konum-yok": "Hesap bağlandı ama Google işletme konumu bulunamadı.",
};

const primary = "btn btn-primary w-full sm:w-auto";
const ghost = "btn btn-ghost w-full sm:w-auto";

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
      <PageHead
        kicker="Ayarlar"
        title="Kanallar ve işletme"
        sub="Çırağın mesaj okuyacağı ve cevap vereceği hesapları buradan bağlarsınız."
        actions={<Link href="/app/onboarding" className="btn btn-ghost">İşletme bilgilerini düzenle</Link>}
      />

      <section className="space-y-4">
        <h2 className="text-[17px] font-semibold tracking-[-0.03em]">Kanalları bağla</h2>
        {sp.durum && messages[sp.durum] && sp.kanal && (
          <Notice>{messages[sp.durum]}</Notice>
        )}
        {sp.durum === "senkron" && (
          <Notice tone="ok">{sp.adet ?? "0"} yeni yorum alındı.</Notice>
        )}
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {defs.map((d) => {
            const ch = channels.find((c) => c.type === d.type);
            const live = d.type === "WHATSAPP" ? true : isLiveConfigured(d.type);
            const connected = Boolean(ch?.active && ch.accessToken);
            const mockOn = Boolean(ch?.active && !ch.accessToken);
            return (
              <div key={d.type} className="card flex min-w-0 flex-col gap-3 p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-[17px] font-semibold tracking-[-0.03em]">{d.title}</h3>
                  <span
                    className={`chip ${connected ? "bg-ok-bg text-ok" : mockOn ? "bg-warn-bg text-warn" : "bg-paper text-soft"}`}
                  >
                    <span className={`h-1.5 w-1.5 rounded-full ${connected ? "bg-ok" : mockOn ? "bg-warn" : "bg-mute"}`} />
                    {connected ? "Bağlı" : mockOn ? "Deneme modu" : "Bağlı değil"}
                  </span>
                </div>
                <p className="text-sm text-soft">{d.desc}</p>
                {connected && ch?.accountName && (
                  <p className="break-words text-sm">Hesap: <span className="font-medium">{ch.accountName}</span></p>
                )}
                {!live && (
                  <Notice tone="warn">
                    Bu kanal henüz canlı bağlantıya açık değil. Deneme modunda örnek mesajlarla çırağı deneyebilirsiniz.
                  </Notice>
                )}
                <div className="mt-auto flex flex-col gap-2 pt-1 sm:flex-row sm:flex-wrap">
                  {d.type === "WHATSAPP" && !connected && (
                    <form action={connectWhatsapp} className="w-full space-y-2">
                      <input name="phoneNumberId" inputMode="numeric" placeholder="Telefon numarası kimliği (Phone Number ID)" aria-label="Telefon numarası kimliği" required className="field !text-sm" />
                      <input name="accessToken" type="password" autoComplete="off" placeholder="Kalıcı erişim anahtarı" aria-label="Kalıcı erişim anahtarı" required className="field !text-sm" />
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
                      <button className={primary}>Deneme modunda aç</button>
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
