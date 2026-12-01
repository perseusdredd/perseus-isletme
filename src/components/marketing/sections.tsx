import type { ReactNode } from "react";
import { Pill, Mark } from "@/components/brand";
import { PinnedTrack } from "./motion";

/** Bölümün arkasındaki ince sütun çizgileri (şablondaki ızgara). */
function Grid({ dark = false }: { dark?: boolean }) {
  const c = dark ? "border-white/[0.06]" : "border-ink/[0.06]";
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 mx-auto grid max-w-[1400px] grid-cols-2 px-5 sm:px-10 md:grid-cols-4">
      {[0, 1, 2, 3].map((i) => (
        <span key={i} className={`border-l ${c} ${i > 1 ? "hidden md:block" : ""} ${i === 3 ? "border-r md:border-r" : ""}`} />
      ))}
    </div>
  );
}

function Meta({ items, dark = false }: { items: string[]; dark?: boolean }) {
  return (
    <div className={`meta flex justify-between ${dark ? "!text-white/45" : ""}`}>
      {items.map((t, i) => (
        <span key={t} className={i === 1 || i === 2 ? "hidden sm:inline" : ""}>{t}</span>
      ))}
    </div>
  );
}

function Kicker({ children, dark = false }: { children: ReactNode; dark?: boolean }) {
  return (
    <p className={`meta flex items-center gap-2 ${dark ? "!text-white/55" : ""}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-red" />
      {children}
    </p>
  );
}

function InboxMock() {
  const rows = [
    { ch: "Google yorumu", who: "Ayşe K.", text: "Baklavalar harikaydı, servis biraz yavaştı.", draft: "Teşekkürler Ayşe Hanım! Servis hızı için ekibimizle konuşacağız." },
    { ch: "Instagram DM", who: "mehmet.t", text: "Cumartesi 12 kişilik masa var mı?", draft: "Merhaba! Cumartesi için 12 kişilik yerimiz var, saat kaç olsun?" },
  ];
  return (
    <div className="w-full max-w-[400px] rounded-[28px] bg-white/10 p-2 ring-1 ring-white/20 backdrop-blur-xl">
      <div className="rounded-[22px] bg-white p-4 text-ink shadow-2xl">
        <div className="mb-3 flex items-center justify-between">
          <span className="text-sm font-semibold tracking-tight">Gelen kutusu</span>
          <span className="chip bg-red/10 text-red-ink">2 taslak hazır</span>
        </div>
        <div className="space-y-2.5">
          {rows.map((r) => (
            <div key={r.who} className="rounded-2xl bg-paper p-3">
              <div className="flex items-center gap-2 text-xs">
                <span className="font-semibold">{r.who}</span>
                <span className="text-soft">{r.ch}</span>
              </div>
              <p className="mt-1 text-sm">{r.text}</p>
              <div className="mt-2 rounded-xl bg-white p-2.5 text-sm ring-1 ring-red/25">
                <span className="text-[11px] font-semibold text-red-ink">Çırak taslağı</span>
                <p className="mt-0.5 text-ink/80">{r.draft}</p>
                <div className="mt-2 flex gap-1.5">
                  <span className="rounded-full bg-bordo px-3 py-1 text-xs text-white">Onayla ve gönder</span>
                  <span className="rounded-full px-3 py-1 text-xs ring-1 ring-line-2">Düzenle</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function Hero() {
  return (
    <section className="relative isolate flex min-h-[100svh] overflow-hidden bg-bordo-3 text-white">
      <div aria-hidden className="leather drift absolute inset-0 -z-10" />
      <div aria-hidden className="absolute inset-0 -z-10 bg-[radial-gradient(120%_80%_at_20%_100%,rgba(10,2,3,.85),transparent_60%)]" />
      <Grid dark />
      <div className="relative mx-auto flex w-full max-w-[1400px] flex-col justify-end gap-10 px-5 pb-8 pt-28 sm:px-10 lg:flex-row lg:items-end lg:justify-between lg:pb-10">
        <div className="max-w-[62rem]">
          <p className="rise inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-xs ring-1 ring-white/15 backdrop-blur">
            <span className="h-1.5 w-1.5 rounded-full bg-red" /> Yerel esnaf için yapay zekâ çırağı
          </p>
          <h1 className="h-display mt-6 text-[clamp(42px,6.3vw,100px)]">
            <span className="rise block" style={{ animationDelay: ".1s" }}>Dükkânınız açıkken,</span>
            <span className="rise block text-white/55" style={{ animationDelay: ".22s" }}>işini bilen bir çırak</span>
            <span className="rise block" style={{ animationDelay: ".34s" }}>yorumlara bakar.</span>
          </h1>
          <div className="rise mt-8 flex flex-col items-start gap-6 sm:flex-row sm:items-center" style={{ animationDelay: ".5s" }}>
            <Pill href="/kayit">Ücretsiz başla</Pill>
            <p className="max-w-sm text-sm text-white/70">
              Google yorumları, Instagram ve WhatsApp mesajları tek kutuda. Önce izler, sonra taslak hazırlar, siz güvendikçe kendi başına yapar.
            </p>
          </div>
        </div>
        <div className="rise hidden lg:block" style={{ animationDelay: ".6s" }}>
          <InboxMock />
        </div>
        <div className="lg:hidden">
          <InboxMock />
        </div>
      </div>
      <div className="absolute inset-x-0 bottom-3 mx-auto max-w-[1400px] px-5 sm:px-10">
        <Meta dark items={["(2026)", "(çırak.01)", "(perseus)", "(aşağı kaydır)"]} />
      </div>
    </section>
  );
}

const problems = [
  { n: "01", t: "Yorumlar", p: "Cevapsız yorum güven kaybettirir. Çırak her yoruma esnafın üslubuyla cevap taslağı yazar.", s: "Çalışıyor" },
  { n: "02", t: "Mesajlar", p: "Instagram ve WhatsApp mesajları aynı kutuya düşer. Fiyat, saat, rezervasyon sorularına taslak hazırdır.", s: "Çalışıyor" },
  { n: "03", t: "Sosyal medya", p: "Ne paylaşacağını düşünmeye vakit yok. Haftalık içerik fikri ve gönderi taslağı hazır gelir.", s: "Yakında" },
  { n: "04", t: "Reklam", p: "Bütçe nereye gidiyor belli değil. Çırak kampanya önerir, onayınız olmadan hiçbir şey yayınlanmaz.", s: "Yakında, en fazla Seviye 2" },
];

export function Problems() {
  return (
    <section id="sorun" className="relative scroll-mt-4 bg-paper">
      <Grid />
      <div className="relative mx-auto max-w-[1400px] px-5 py-24 sm:px-10 sm:py-32">
        <Kicker>Sorun ve çözüm</Kicker>
        <h2 className="h-section reveal mt-5 max-w-4xl">
          Usta dükkânda, telefon cepte. <span className="text-ink/35">Mesajlar birikir.</span>
        </h2>
        <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {problems.map((x, i) => (
            <article key={x.t} className="card reveal flex flex-col p-6" style={{ transitionDelay: `${i * 80}ms` }}>
              <span className="meta">{x.n}</span>
              <h3 className="mt-10 text-2xl font-semibold tracking-[-0.04em]">{x.t}</h3>
              <p className="mt-2 flex-1 text-[15px] leading-relaxed text-soft">{x.p}</p>
              <p className="mt-6 flex items-center gap-2 text-xs font-medium">
                <span className={`h-1.5 w-1.5 rounded-full ${x.s === "Çalışıyor" ? "bg-ok" : "bg-mute"}`} />
                {x.s}
              </p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

const levels = [
  { n: 1, t: "İzler", d: "Öneri verir, hiçbir şey göndermez. Metni siz gönderirsiniz.", r: "Çırak" },
  { n: 2, t: "Hazırlar", d: "Taslak yazar, siz onaylayınca gider. Düzeltmelerinizden öğrenir.", r: "Çırak" },
  { n: 3, t: "Yapar", d: "Kuralı belli, tekrar eden işleri kendi başına yapar.", r: "Kalfa" },
  { n: 4, t: "Yürütür", d: "İşi baştan sona yürütür, haftalık raporla denetlenir.", r: "Usta" },
];

export function Apprenticeship() {
  return (
    <section id="cirak" className="relative scroll-mt-0 bg-bordo-3 text-white">
      <PinnedTrack
        head={
          <div className="mx-auto flex max-w-[1400px] flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <Kicker dark>Çıraklık modeli</Kicker>
              <h2 className="h-section mt-5 max-w-3xl">
                Güveni siz verirsiniz, <span className="text-white/45">çırak kazanır.</span>
              </h2>
            </div>
            <p className="max-w-sm text-white/65">
              Hata yaparsa ya da taslakları sık reddedilirse çırak kendiliğinden bir basamak iner. Kontrol her zaman sizde.
            </p>
          </div>
        }
      >
        {levels.map((l) => (
          <article key={l.n} className="relative flex min-h-[340px] flex-col overflow-hidden rounded-[28px] bg-white p-7 text-ink">
            <div className="flex items-center justify-between">
              <span className="chip bg-paper text-soft">{l.r}</span>
              <span className="meta">Seviye {l.n}/4</span>
            </div>
            <span className="h-display mt-6 text-[120px] leading-none text-bordo">{l.n}</span>
            <div className="mt-auto pt-6">
            <h3 className="text-3xl font-semibold tracking-[-0.045em]">{l.t}</h3>
            <p className="mt-2 min-h-12 text-soft">{l.d}</p>
            </div>
            <div className="mt-5 flex gap-1">
              {[1, 2, 3, 4].map((i) => (
                <span key={i} className={`h-1.5 flex-1 rounded-full ${i <= l.n ? "bg-red" : "bg-paper-2"}`} />
              ))}
            </div>
          </article>
        ))}
      </PinnedTrack>
    </section>
  );
}

const diffs = [
  { t: "Yerel esnafa göre", p: "Genel pazarlamacı değil: kafe, berber, fırın, diş kliniği. Dili de üslubu da sizin." },
  { t: "Tek kutu", p: "Yorum, mesaj ve reklam aynı yerde. Beş ayrı uygulamaya girmezsiniz." },
  { t: "Araç değil, çalışan", p: "Kurulum ve ayar uğraşı yok. Çırak işi yapar, siz onaylarsınız." },
];

export function Difference() {
  return (
    <section id="fark" className="relative scroll-mt-4 bg-paper">
      <Grid />
      <div className="relative mx-auto max-w-[1400px] px-5 py-24 sm:px-10 sm:py-32">
        <div className="text-center">
          <div className="flex justify-center"><Kicker>Fark</Kicker></div>
          <h2 className="h-section reveal mx-auto mt-5 max-w-4xl">
            Araç değil, <span className="text-ink/35">çalışan veriyoruz.</span>
          </h2>
        </div>
        <div className="mt-16 grid gap-px overflow-hidden rounded-[28px] bg-line md:grid-cols-3">
          {diffs.map((d, i) => (
            <div key={d.t} className="reveal bg-paper p-7 sm:p-9" style={{ transitionDelay: `${i * 90}ms` }}>
              <span className="meta">0{i + 1}</span>
              <h3 className="mt-8 text-2xl font-semibold tracking-[-0.04em]">{d.t}</h3>
              <p className="mt-2 text-soft">{d.p}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

const road = [
  { s: "Şimdi", t: "Yorumlar ve mesajlar", d: "Google yorumları, Instagram ve WhatsApp, gerçek yapay zekâ ajanı ve onay akışı." },
  { s: "Sıradaki", t: "Sosyal medya", d: "İçerik takvimi ve gönderi taslakları." },
  { s: "Sonra", t: "Reklam", d: "Kampanya önerileri, yayın daima onayınızla." },
];

export function Roadmap() {
  return (
    <section id="yol" className="relative scroll-mt-4 bg-ink text-white">
      <Grid dark />
      <div className="relative mx-auto max-w-[1400px] px-5 py-24 sm:px-10 sm:py-32">
        <Kicker dark>Yol haritası</Kicker>
        <h2 className="h-section reveal mt-5">
          Adım adım <span className="text-white/45">büyüyoruz.</span>
        </h2>
        <ol className="mt-14 border-t border-white/10">
          {road.map((r, i) => (
            <li key={r.t} className="reveal grid gap-2 border-b border-white/10 py-7 md:grid-cols-[180px_1fr_1fr] md:items-baseline md:gap-8">
              <span className={`meta ${i === 0 ? "!text-red" : "!text-white/45"}`}>{r.s}</span>
              <h3 className="text-[clamp(26px,3vw,40px)] font-semibold tracking-[-0.045em]">{r.t}</h3>
              <p className="text-white/60">{r.d}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

export function Pricing() {
  return (
    <section id="fiyat" className="relative scroll-mt-4 bg-paper">
      <Grid />
      <div className="relative mx-auto max-w-[1400px] px-5 py-24 sm:px-10 sm:py-32">
        <Kicker>Fiyat</Kicker>
        <h2 className="h-section reveal mt-5 max-w-3xl">
          Modül başına <span className="text-ink/35">sabit aylık ücret.</span>
        </h2>
        <div className="mt-14 grid gap-4 md:grid-cols-2">
          <div className="card reveal p-8">
            <p className="text-2xl font-semibold tracking-[-0.04em]">Sade ve öngörülebilir</p>
            <ul className="mt-6 space-y-3 text-soft">
              {["Her modül için tek sabit aylık ücret", "İstediğiniz modülü açın, istediğiniz zaman kapatın", "Kullanım başına sürpriz fatura yok"].map((t) => (
                <li key={t} className="flex gap-3"><span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-red" />{t}</li>
              ))}
            </ul>
          </div>
          <div className="leather reveal relative overflow-hidden rounded-[18px] p-8 text-white">
            <p className="text-2xl font-semibold tracking-[-0.04em]">Seviye atlamak ücreti artırmaz</p>
            <p className="mt-6 text-white/75">
              Çırak usta olunca da aynı ücreti ödersiniz. Güven verdikçe sizin işiniz azalır, faturanız büyümez.
            </p>
            <p className="meta mt-8 !text-white/50">Net rakamlar lansmanda açıklanacak.</p>
          </div>
        </div>
      </div>
    </section>
  );
}

export function FinalCta() {
  return (
    <section className="leather relative isolate overflow-hidden text-white">
      <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-b from-black/10 to-black/60" />
      <div className="mx-auto flex max-w-[1400px] flex-col items-center px-5 py-28 text-center sm:px-10 sm:py-40">
        <Mark size={56} tone="light" />
        <h2 className="h-display reveal mt-8 text-[clamp(44px,8vw,120px)]">
          Çırağınızı <span className="text-white/55">bugün</span> işe alın.
        </h2>
        <p className="mt-6 max-w-md text-white/70">İşletmenizi tanıtın, çırak izlemeye başlasın. Kayıt ücretsiz.</p>
        <div className="mt-10"><Pill href="/kayit">Ücretsiz kayıt ol</Pill></div>
      </div>
    </section>
  );
}
