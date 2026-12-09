import Link from "next/link";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/admin";
import { estimateCost, totalTokens, type UsageRow } from "@/lib/agent/ai";
import { checkBusinessKey, removeBusinessKey, saveBusinessKey } from "@/lib/admin-actions";
import { PageHead } from "@/components/app/ui";

export const dynamic = "force-dynamic";

const DAY = 86400_000;
const usd = (n: number) => "$" + n.toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const tok = (n: number) =>
  n >= 1_000_000 ? `${(n / 1_000_000).toLocaleString("tr-TR", { maximumFractionDigits: 1 })} M` : n >= 1000 ? `${(n / 1000).toLocaleString("tr-TR", { maximumFractionDigits: 1 })} B` : String(n);
const date = (d: Date) => d.toLocaleDateString("tr-TR", { day: "numeric", month: "short", year: "numeric", timeZone: "Europe/Istanbul" });
const CH: Record<string, string> = { INSTAGRAM: "Instagram", WHATSAPP: "WhatsApp", GOOGLE: "Google", MOCK: "Deneme" };
const MOD: Record<string, string> = { REVIEWS: "Yorumlar", SOCIAL: "Sosyal medya", ADS: "Reklam" };
const LEVEL = ["", "İzler", "Hazırlar", "Yapar", "Yürütür"];

type Row = UsageRow & { businessId: string; kind: string; keySource: string; createdAt: Date };

/** Son n günün günlük token toplamları (eskiden yeniye). */
function daily(rows: Row[], n: number, now: number) {
  const start = Math.floor(now / DAY) * DAY - (n - 1) * DAY;
  const out = Array.from({ length: n }, () => 0);
  for (const r of rows) {
    const i = Math.floor((r.createdAt.getTime() - start) / DAY);
    if (i >= 0 && i < n) out[i] += r.inputTokens + r.outputTokens + r.cacheRead + r.cacheWrite;
  }
  return out;
}

/** Bu ayın başı ve grafikler için son 14 günü kapsayan başlangıç. */
function timeWindow() {
  const now = Date.now();
  const d = new Date(now);
  const monthStart = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1));
  const since = new Date(Math.min(monthStart.getTime(), Math.floor(now / DAY) * DAY - 13 * DAY));
  return { now, monthStart, since };
}

function Bars({ values, tall }: { values: number[]; tall?: boolean }) {
  const max = Math.max(1, ...values);
  return (
    <div className={`flex items-end gap-1 ${tall ? "h-36" : "h-10"}`} aria-hidden>
      {values.map((v, i) => (
        <i key={i} className={`block flex-1 rounded-t ${i === values.length - 1 ? "bg-red" : "bg-paper-2"}`} style={{ height: `${Math.max(4, (v / max) * 100)}%` }} />
      ))}
    </div>
  );
}

const NOTICE: Record<string, [string, string]> = {
  kaydedildi: ["ok", "Anahtar denendi ve şifreli olarak kaydedildi."],
  bicim: ["err", "Bu bir Claude API anahtarına benzemiyor (sk-ant- ile başlamalı). Hiçbir şey değişmedi."],
  gecersiz: ["err", "Anahtar denenirken reddedildi. Hiçbir şey değişmedi."],
  "test-ok": ["ok", "Anahtar çalışıyor."],
  "test-hata": ["err", "Anahtar artık çalışmıyor. Yenisini girin ya da kaldırın."],
  kaldirildi: ["ok", "Anahtar silindi, işletme ortak anahtara döndü."],
  yok: ["err", "Bu işletmenin kendi anahtarı yok."],
};

export default async function AdminPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireAdmin();
  const sp = await searchParams;
  const { now, monthStart, since } = timeWindow();

  const businesses = await db.business.findMany({
    orderBy: { createdAt: "asc" },
    include: {
      user: { select: { email: true, name: true, createdAt: true } },
      channels: { select: { type: true, active: true, accessToken: true } },
      modules: { select: { type: true, level: true, maxLevel: true } },
      _count: { select: { contacts: true, conversations: true } },
    },
  });
  const [usage, approvals, inbound] = await Promise.all([
    db.aiUsage.findMany({
      where: { createdAt: { gte: since } },
      select: { businessId: true, kind: true, keySource: true, model: true, inputTokens: true, outputTokens: true, cacheRead: true, cacheWrite: true, createdAt: true },
    }) as Promise<Row[]>,
    db.approval.findMany({
      where: { decidedAt: { gte: monthStart }, status: { in: ["APPROVED", "REJECTED"] } },
      select: { status: true, task: { select: { businessId: true } } },
    }),
    Promise.all(
      businesses.map((b) =>
        db.message.count({ where: { direction: "INBOUND", createdAt: { gte: monthStart }, conversation: { businessId: b.id } } }),
      ),
    ),
  ]);

  const stats = businesses.map((b, i) => {
    const rows = usage.filter((u) => u.businessId === b.id);
    const month = rows.filter((u) => u.createdAt >= monthStart);
    const ap = approvals.filter((a) => a.task.businessId === b.id);
    const yes = ap.filter((a) => a.status === "APPROVED").length;
    return {
      b,
      inbound: inbound[i],
      decided: ap.length,
      yes,
      rate: ap.length ? Math.round((yes / ap.length) * 100) : null,
      cost: estimateCost(month),
      tokens: totalTokens(month),
      month,
      week: daily(rows, 7, now),
      days14: daily(rows, 14, now),
    };
  });
  const totalDecided = stats.reduce((s, x) => s + x.decided, 0);
  const totalYes = stats.reduce((s, x) => s + x.yes, 0);
  const sel = stats.find((s) => s.b.id === sp.b) ?? stats[0];
  const tab = sp.sekme === "anahtar" || sp.sekme === "hesap" ? sp.sekme : "kullanim";
  const notice = sp.durum ? NOTICE[sp.durum] : undefined;
  const link = (id: string, sekme = tab) => `/yonetim?b=${id}&sekme=${sekme}#ayrinti`;

  return (
    <div className="space-y-5">
      <PageHead kicker="Yönetim" title="Genel bakış" sub="Tüm işletmelerin bu ayki kullanımı. Bir karta tıklayın, ayrıntısı aşağıda açılsın." />

      <section className="leather relative isolate grid grid-cols-2 gap-4 overflow-hidden rounded-[22px] p-5 text-white sm:p-6 md:grid-cols-4">
        <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-br from-black/10 to-black/45" />
        {[
          ["İşletme", String(businesses.length)],
          ["Bu ay gelen mesaj", inbound.reduce((s, n) => s + n, 0).toLocaleString("tr-TR")],
          ["Onay oranı", totalDecided ? `%${Math.round((totalYes / totalDecided) * 100)}` : "—"],
          ["Tahmini maliyet", usd(stats.reduce((s, x) => s + x.cost, 0))],
        ].map(([l, v]) => (
          <div key={l}>
            <p className="text-xs text-white/70">{l}</p>
            <p className="mt-1 font-[family-name:var(--font-sans-tight)] text-[30px] font-bold leading-none tracking-[-0.04em]">{v}</p>
          </div>
        ))}
      </section>

      {businesses.length === 0 ? (
        <p className="card p-6 text-sm text-soft">Henüz işletme yok.</p>
      ) : (
        <div className="grid gap-3.5 md:grid-cols-2 xl:grid-cols-3">
          {stats.map((s) => {
            const connected = s.b.channels.some((c) => c.active && c.type !== "MOCK");
            return (
              <Link
                key={s.b.id}
                href={link(s.b.id)}
                className={`card flex flex-col gap-3 p-4 transition-shadow ${s.b.id === sel?.b.id ? "shadow-[0_0_0_2px_var(--red)]" : "hover:shadow-[0_0_0_1px_var(--line-2)]"}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="truncate text-base font-semibold tracking-[-0.02em]">{s.b.name}</h3>
                    <p className="truncate text-xs text-soft">{s.b.category} · {s.b.city}</p>
                  </div>
                  {s.b.aiKeyEnc ? (
                    <span className={`chip shrink-0 ${s.b.aiKeyOk === false ? "bg-[#fdecea] text-red-ink" : "bg-ok-bg text-ok"}`}>{s.b.aiKeyOk === false ? "Anahtar hatalı" : "Kendi anahtarı"}</span>
                  ) : connected ? (
                    <span className="chip shrink-0 bg-paper text-soft ring-1 ring-line">Ortak anahtar</span>
                  ) : (
                    <span className="chip shrink-0 bg-warn-bg text-warn">Kanal yok</span>
                  )}
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {[
                    ["Mesaj", s.inbound.toLocaleString("tr-TR")],
                    ["Onay", s.rate == null ? "—" : `%${s.rate}`],
                    ["Maliyet", usd(s.cost)],
                  ].map(([l, v]) => (
                    <div key={l} className="rounded-xl bg-paper px-2.5 py-2">
                      <p className="text-[11px] text-mute">{l}</p>
                      <p className="text-[15px] font-semibold tabular-nums">{v}</p>
                    </div>
                  ))}
                </div>
                <Bars values={s.week} />
              </Link>
            );
          })}
        </div>
      )}

      {sel && (
        <section id="ayrinti" className="scroll-mt-4 space-y-3.5">
          <nav className="flex gap-1 overflow-x-auto border-b border-line" aria-label="Ayrıntı sekmeleri">
            {[
              ["kullanim", "Kullanım"],
              ["anahtar", "API anahtarı"],
              ["hesap", "Hesap"],
            ].map(([k, l]) => (
              <Link
                key={k}
                href={link(sel.b.id, k)}
                className={`-mb-px whitespace-nowrap border-b-2 px-3 py-2.5 text-sm ${tab === k ? "border-red font-medium text-ink" : "border-transparent text-soft hover:text-ink"}`}
              >
                {l}
              </Link>
            ))}
            <span className="ml-auto self-center truncate pl-3 text-sm font-medium">{sel.b.name}</span>
          </nav>

          {notice && (
            <p className={`rounded-2xl px-4 py-3 text-sm ${notice[0] === "ok" ? "bg-ok-bg text-ok" : "bg-[#fdecea] text-red-ink"}`}>{notice[1]}</p>
          )}

          {tab === "kullanim" && (
            <div className="grid gap-3.5 lg:grid-cols-[1.3fr_1fr]">
              <div className="card p-5">
                <h3 className="text-[15px] font-semibold tracking-[-0.02em]">Son 14 gün token</h3>
                <div className="mt-4"><Bars values={sel.days14} tall /></div>
                <p className="mt-2 text-xs text-soft">
                  Bu ay taslak: {tok(totalTokens(sel.month.filter((r) => r.kind === "DRAFT")))} token · Hafıza: {tok(totalTokens(sel.month.filter((r) => r.kind === "MEMORY")))} token
                </p>
              </div>
              <div className="card p-5">
                <h3 className="text-[15px] font-semibold tracking-[-0.02em]">Bu ay</h3>
                <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
                  <dt className="text-soft">Gelen mesaj</dt><dd className="text-right font-medium tabular-nums">{sel.inbound}</dd>
                  <dt className="text-soft">Yapay zekâ çağrısı</dt><dd className="text-right font-medium tabular-nums">{sel.month.length}</dd>
                  <dt className="text-soft">Onay / red</dt><dd className="text-right font-medium tabular-nums">{sel.yes} / {sel.decided - sel.yes}</dd>
                  <dt className="text-soft">Token</dt><dd className="text-right font-medium tabular-nums">{tok(sel.tokens)}</dd>
                  <dt className="text-soft">Kendi anahtarıyla</dt><dd className="text-right font-medium tabular-nums">{usd(estimateCost(sel.month.filter((r) => r.keySource === "OWN")))}</dd>
                  <dt className="text-soft">Ortak anahtarla</dt><dd className="text-right font-medium tabular-nums">{usd(estimateCost(sel.month.filter((r) => r.keySource === "SHARED")))}</dd>
                </dl>
                <p className="mt-3 text-xs text-mute">Maliyet, Anthropic liste fiyatıyla yapılan tahmindir; kesin tutar Anthropic faturasındadır.</p>
              </div>
            </div>
          )}

          {tab === "anahtar" && (
            <div className="grid gap-3.5 lg:grid-cols-2">
              <div className="card p-5">
                <h3 className="text-[15px] font-semibold tracking-[-0.02em]">Claude API anahtarı</h3>
                {sel.b.aiKeyEnc ? (
                  <>
                    <p className="mt-3 rounded-xl border border-line bg-paper px-3 py-2.5 font-mono text-[13px]">sk-ant-•••• {sel.b.aiKeyLast4}</p>
                    <p className="mt-2 text-xs text-soft">
                      {sel.b.aiKeyOk === false ? "Son denemede çalışmadı" : "Çalışıyor"}
                      {sel.b.aiKeyCheckedAt ? ` · son deneme ${date(sel.b.aiKeyCheckedAt)}` : ""}
                      {sel.b.aiKeySetAt ? ` · ${date(sel.b.aiKeySetAt)} tarihinde girildi` : ""}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <form action={checkBusinessKey}><input type="hidden" name="businessId" value={sel.b.id} /><button className="btn btn-ghost !px-3.5 !py-1.5 text-[13px]">Test et</button></form>
                      <form action={removeBusinessKey}><input type="hidden" name="businessId" value={sel.b.id} /><button className="btn btn-ghost !px-3.5 !py-1.5 text-[13px] text-red-ink">Kaldır</button></form>
                    </div>
                  </>
                ) : (
                  <p className="mt-2 text-sm text-soft">Bu işletme ortak anahtarı kullanıyor. Kendi anahtarını girerseniz maliyet o anahtarın hesabına yazılır.</p>
                )}
              </div>
              <form action={saveBusinessKey} className="card flex flex-col gap-2.5 p-5">
                <h3 className="text-[15px] font-semibold tracking-[-0.02em]">{sel.b.aiKeyEnc ? "Anahtarı değiştir" : "Kendi anahtarını ver"}</h3>
                <input type="hidden" name="businessId" value={sel.b.id} />
                <input
                  name="key"
                  type="password"
                  autoComplete="off"
                  spellCheck={false}
                  required
                  placeholder="sk-ant-…"
                  className="field font-mono"
                  aria-label="Yeni Claude API anahtarı"
                />
                <button className="btn btn-ink self-start">Kaydet ve test et</button>
                <p className="text-xs text-mute">Anahtar önce denenir, çalışırsa şifreli saklanır. Tam hâli bir daha gösterilmez; yalnızca son 4 karakteri görünür. Kaldırılırsa işletme ortak anahtara döner.</p>
              </form>
            </div>
          )}

          {tab === "hesap" && (
            <div className="grid gap-3.5 lg:grid-cols-2">
              <div className="card p-5">
                <h3 className="text-[15px] font-semibold tracking-[-0.02em]">Hesap</h3>
                <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
                  <dt className="text-soft">Sahibi</dt><dd className="truncate font-medium">{sel.b.user.name ?? "—"}</dd>
                  <dt className="text-soft">E-posta</dt><dd className="truncate font-medium">{sel.b.user.email}</dd>
                  <dt className="text-soft">Kayıt</dt><dd className="font-medium">{date(sel.b.user.createdAt)}</dd>
                  <dt className="text-soft">İşletme</dt><dd className="truncate font-medium">{sel.b.category} · {sel.b.city}</dd>
                  <dt className="text-soft">Ton</dt><dd className="font-medium">{sel.b.tone}</dd>
                  <dt className="text-soft">Konuşma / kişi</dt><dd className="font-medium tabular-nums">{sel.b._count.conversations} / {sel.b._count.contacts}</dd>
                </dl>
              </div>
              <div className="card p-5">
                <h3 className="text-[15px] font-semibold tracking-[-0.02em]">Kanallar ve seviyeler</h3>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {sel.b.channels.length ? (
                    sel.b.channels.map((c, i) => (
                      <span key={i} className={`chip ring-1 ${c.active && c.accessToken ? "bg-ok-bg text-ok ring-ok/20" : "bg-paper text-soft ring-line"}`}>
                        {CH[c.type] ?? c.type} · {c.active && c.accessToken ? "bağlı" : c.active ? "deneme" : "kapalı"}
                      </span>
                    ))
                  ) : (
                    <span className="text-sm text-soft">Kanal yok</span>
                  )}
                </div>
                <ul className="mt-4 space-y-1.5 text-sm">
                  {sel.b.modules.map((m) => (
                    <li key={m.type} className="flex justify-between">
                      <span className="text-soft">{MOD[m.type] ?? m.type}</span>
                      <span className="font-medium">{m.level} · {LEVEL[m.level]}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
