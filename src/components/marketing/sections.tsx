import Link from "next/link";
import type { ReactNode } from "react";

function Wrap({ id, children, dark, className = "" }: { id?: string; children: ReactNode; dark?: boolean; className?: string }) {
  return (
    <section id={id} className={`scroll-mt-16 ${dark ? "bg-[#1d2a44] text-[#fbf6ec]" : "text-[#1d2a44]"} ${className}`}>
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">{children}</div>
    </section>
  );
}

function H2({ children, kicker }: { children: ReactNode; kicker: string }) {
  return (
    <div className="max-w-2xl">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#c4651b]">{kicker}</p>
      <h2 className="mt-3 font-[family-name:var(--font-display)] text-3xl leading-tight sm:text-5xl">{children}</h2>
    </div>
  );
}

function InboxMock() {
  const rows = [
    { ch: "Google", who: "Ayşe K.", text: "Baklavalar harikaydı, servis biraz yavaştı.", tag: "Yorum", c: "#4285f4", draft: "Teşekkürler Ayşe Hanım! Servis hızı için ekibimizle konuşacağız." },
    { ch: "Instagram", who: "mehmet.t", text: "Cumartesi 12 kişilik masa var mı?", tag: "DM", c: "#d6336c", draft: "Merhaba! Cumartesi için 12 kişilik yerimiz var, saat kaç olsun?" },
  ];
  return (
    <div className="rounded-3xl border border-[#1d2a44]/10 bg-white p-4 text-[#1d2a44] shadow-[0_30px_60px_-30px_rgba(29,42,68,.4)] sm:p-5">
      <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-[#1d2a44]/50">Gelen kutusu</p>
      <div className="space-y-3">
        {rows.map((r) => (
          <div key={r.who} className="rounded-2xl bg-[#fbf6ec] p-3">
            <div className="flex items-center gap-2 text-xs">
              <span className="h-2 w-2 rounded-full" style={{ background: r.c }} />
              <span className="font-semibold">{r.ch}</span>
              <span className="text-[#1d2a44]/50">{r.who}</span>
              <span className="ml-auto rounded-full bg-[#1d2a44]/10 px-2 py-0.5">{r.tag}</span>
            </div>
            <p className="mt-1.5 text-sm">{r.text}</p>
            <div className="mt-2 rounded-xl border border-dashed border-[#c4651b]/60 bg-white p-2.5 text-sm">
              <span className="text-xs font-semibold text-[#c4651b]">Çırak taslağı</span>
              <p className="mt-0.5 text-[#1d2a44]/80">{r.draft}</p>
              <div className="mt-2 flex gap-2">
                <span className="rounded-full bg-[#1d2a44] px-3 py-1 text-xs text-[#fbf6ec]">Onayla ve gönder</span>
                <span className="rounded-full border border-[#1d2a44]/20 px-3 py-1 text-xs">Düzenle</span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function Hero() {
  return (
    <section className="relative overflow-hidden bg-[#fbf6ec] text-[#1d2a44]">
      <div aria-hidden className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-[#f2a65a]/30 blur-3xl" />
      <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-4 py-14 sm:px-6 sm:py-24 lg:grid-cols-[1.1fr_1fr]">
        <div>
          <p className="inline-block rounded-full border border-[#1d2a44]/20 px-3 py-1 text-xs font-medium">Yerel esnaf için yapay zeka çırağı</p>
          <h1 className="mt-5 font-[family-name:var(--font-display)] text-4xl leading-[1.05] sm:text-6xl">
            Dükkânınız açıkken, <em className="text-[#c4651b]">işini bilen bir çırak</em> yorumlara bakar.
          </h1>
          <p className="mt-5 max-w-xl text-lg text-[#1d2a44]/75">
            Perseus; Google yorumlarınızı, Instagram mesajlarınızı ve reklamlarınızı tek kutuda toplar. Önce izler, sonra taslak hazırlar, siz güvendikçe kendi başına yapar.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link href="/kayit" className="rounded-full bg-[#1d2a44] px-6 py-3.5 text-center font-medium text-[#fbf6ec]">Ücretsiz başla</Link>
            <a href="#cirak" className="rounded-full border border-[#1d2a44]/25 px-6 py-3.5 text-center font-medium">Çıraklık modeli nedir?</a>
          </div>
        </div>
        <InboxMock />
      </div>
    </section>
  );
}

const problems = [
  { t: "Yorumlar", p: "Cevapsız yorum güven kaybettirir. Çırak her yoruma esnafın üslubuyla cevap taslağı yazar.", s: "Gerçek ajan", e: "★" },
  { t: "Sosyal medya", p: "Ne paylaşacağını düşünmeye vakit yok. Haftalık içerik fikri ve gönderi taslağı hazır gelir.", s: "Demo", e: "◧" },
  { t: "Reklam", p: "Bütçe nereye gidiyor belli değil. Çırak kampanya önerir; onayınız olmadan hiçbir şey yayınlanmaz.", s: "Demo, en fazla Seviye 2", e: "◎" },
];

export function Problems() {
  return (
    <Wrap id="sorun" className="bg-white">
      <H2 kicker="Sorun ve çözüm">Usta dükkânda, telefon cepte, mesajlar birikir.</H2>
      <div className="mt-10 grid gap-4 md:grid-cols-3">
        {problems.map((x) => (
          <article key={x.t} className="rounded-3xl bg-[#fbf6ec] p-6">
            <span className="text-3xl text-[#c4651b]" aria-hidden>{x.e}</span>
            <h3 className="mt-3 font-[family-name:var(--font-display)] text-2xl">{x.t}</h3>
            <p className="mt-2 text-[#1d2a44]/75">{x.p}</p>
            <p className="mt-4 text-xs font-semibold uppercase tracking-wider text-[#1d2a44]/55">{x.s}</p>
          </article>
        ))}
      </div>
    </Wrap>
  );
}

const levels = [
  { n: 1, t: "İzler", d: "Öneri verir, hiçbir şey göndermez." },
  { n: 2, t: "Hazırlar", d: "Taslak yazar, siz onaylayınca gider." },
  { n: 3, t: "Yapar", d: "Kuralı belli işi kendi başına yapar." },
  { n: 4, t: "Yürütür", d: "Haftalık raporla denetlenir." },
];
const ranks = [
  { t: "Çırak", d: "Yeni başlar. Seviye 1 ve 2." },
  { t: "Kalfa", d: "Tekrar eden işleri öğrenir. Seviye 3." },
  { t: "Usta", d: "İşi baştan sona yürütür. Seviye 4." },
];

export function Apprenticeship() {
  return (
    <Wrap id="cirak" dark>
      <H2 kicker="Çıraklık modeli">Güveni siz verirsiniz, çırak kazanır.</H2>
      <div className="mt-8 flex flex-wrap gap-3">
        {ranks.map((r) => (
          <div key={r.t} className="rounded-2xl border border-[#fbf6ec]/20 px-4 py-3">
            <p className="font-[family-name:var(--font-display)] text-xl text-[#f2a65a]">{r.t}</p>
            <p className="text-sm text-[#fbf6ec]/70">{r.d}</p>
          </div>
        ))}
      </div>
      <ol className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {levels.map((l) => (
          <li key={l.n} className="rounded-3xl bg-[#fbf6ec]/[0.06] p-6 ring-1 ring-[#fbf6ec]/15">
            <span className="font-[family-name:var(--font-display)] text-5xl text-[#f2a65a]">{l.n}</span>
            <h3 className="mt-2 text-xl font-semibold">{l.t}</h3>
            <p className="mt-1 text-[#fbf6ec]/75">{l.d}</p>
          </li>
        ))}
      </ol>
      <p className="mt-8 max-w-2xl text-[#fbf6ec]/80">
        Hata yaparsa ya da çok taslağı reddedilirse çırak otomatik olarak bir basamak aşağı iner. Kontrol her zaman sizde.
      </p>
    </Wrap>
  );
}

const diffs = [
  { t: "Hedef kitle", p: "Genel pazarlamacı değil, yerel esnaf: kafe, berber, fırın, diş kliniği." },
  { t: "Tek iş alanı", p: "Yorum, mesaj ve reklam aynı kutuda. Beş ayrı araca girmezsiniz." },
  { t: "Hizmet olarak", p: "Araç kurmazsınız. Çırak işi yapar, siz sadece onaylarsınız." },
];

export function Difference() {
  return (
    <Wrap id="fark" className="bg-white">
      <H2 kicker="Adapik'ten fark">Araç değil, çalışan veriyoruz.</H2>
      <div className="mt-10 grid gap-4 md:grid-cols-3">
        {diffs.map((d) => (
          <div key={d.t} className="border-t-2 border-[#c4651b] pt-4">
            <h3 className="font-[family-name:var(--font-display)] text-2xl">{d.t}</h3>
            <p className="mt-2 text-[#1d2a44]/75">{d.p}</p>
          </div>
        ))}
      </div>
    </Wrap>
  );
}

const road = [
  { s: "Şimdi", t: "Yorumlar", d: "Google yorumları, gerçek Claude ajanı, onay akışı." },
  { s: "Sıradaki", t: "Instagram DM", d: "Mesajlar aynı gelen kutusuna düşer." },
  { s: "Sonra", t: "Sosyal medya", d: "İçerik takvimi ve gönderi taslakları." },
  { s: "Daha sonra", t: "Reklam", d: "Kampanya önerileri, yayın daima onayınızla." },
];

export function Roadmap() {
  return (
    <Wrap id="yol">
      <H2 kicker="Yol haritası">Adım adım büyüyoruz.</H2>
      <ol className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {road.map((r, i) => (
          <li key={r.t} className="rounded-3xl border border-[#1d2a44]/15 p-6">
            <span className={`text-xs font-semibold uppercase tracking-wider ${i === 0 ? "text-[#c4651b]" : "text-[#1d2a44]/50"}`}>{r.s}</span>
            <h3 className="mt-2 font-[family-name:var(--font-display)] text-2xl">{r.t}</h3>
            <p className="mt-1 text-[#1d2a44]/75">{r.d}</p>
          </li>
        ))}
      </ol>
    </Wrap>
  );
}

export function Pricing() {
  return (
    <Wrap id="fiyat" className="bg-white">
      <H2 kicker="Fiyat fikri">Modül başına sabit aylık ücret.</H2>
      <div className="mt-10 grid gap-4 md:grid-cols-2">
        <div className="rounded-3xl bg-[#fbf6ec] p-7">
          <p className="font-[family-name:var(--font-display)] text-2xl">Sade ve öngörülebilir</p>
          <ul className="mt-4 space-y-2 text-[#1d2a44]/80">
            <li>Her modül için tek sabit aylık ücret</li>
            <li>İstediğiniz modülü açın, istediğiniz zaman kapatın</li>
            <li>Kullanım başına sürpriz fatura yok</li>
          </ul>
        </div>
        <div className="rounded-3xl bg-[#1d2a44] p-7 text-[#fbf6ec]">
          <p className="font-[family-name:var(--font-display)] text-2xl text-[#f2a65a]">Seviye atlamak ücreti artırmaz</p>
          <p className="mt-4 text-[#fbf6ec]/80">
            Çırak Usta olunca da aynı ücreti ödersiniz. Güven verdikçe sizin işiniz azalır, faturanız büyümez.
          </p>
          <p className="mt-4 text-sm text-[#fbf6ec]/60">Net rakamlar lansmanda açıklanacak.</p>
        </div>
      </div>
    </Wrap>
  );
}

export function FinalCta() {
  return (
    <section className="bg-[#f2a65a] text-[#1d2a44]">
      <div className="mx-auto max-w-4xl px-4 py-16 text-center sm:px-6 sm:py-20">
        <h2 className="font-[family-name:var(--font-display)] text-3xl sm:text-5xl">Çırağınızı bugün işe alın.</h2>
        <p className="mx-auto mt-4 max-w-xl text-lg">İşletmenizi tanıtın, çırak izlemeye başlasın. Kayıt ücretsiz.</p>
        <Link href="/kayit" className="mt-8 inline-block rounded-full bg-[#1d2a44] px-8 py-4 font-medium text-[#fbf6ec]">Ücretsiz kayıt ol</Link>
      </div>
    </section>
  );
}
