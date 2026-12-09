import Link from "next/link";
import { redirect } from "next/navigation";
import { getBusiness } from "@/app/api/inbox/session";
import { db } from "@/lib/db";
import { linkOrphanConversations } from "@/lib/contacts";
import { addContactNote, clearContactMemory, deleteContactNote } from "@/lib/contact-actions";
import { PageHead } from "@/components/app/ui";

export const dynamic = "force-dynamic";

const CH: Record<string, { name: string; cls: string }> = {
  INSTAGRAM: { name: "Instagram", cls: "bg-[#fde8e6] text-red-ink" },
  WHATSAPP: { name: "WhatsApp", cls: "bg-ok-bg text-ok" },
  GOOGLE: { name: "Google", cls: "bg-[#e8eefb] text-[#2c4fa8]" },
  MOCK: { name: "Deneme", cls: "bg-paper-2 text-soft" },
};
const KIND_LABEL: Record<string, string> = { STYLE: "Tarz", LIKE: "Sever", DISLIKE: "İstemez", CAUTION: "Dikkat" };

const initials = (n: string) =>
  n.trim().split(/\s+/).slice(0, 2).map((w) => w[0]?.toLocaleUpperCase("tr-TR") ?? "").join("") || "?";
const day = (d: Date) => d.toLocaleDateString("tr-TR", { day: "numeric", month: "short", timeZone: "Europe/Istanbul" });
const month = (d: Date) => d.toLocaleDateString("tr-TR", { month: "long", year: "numeric", timeZone: "Europe/Istanbul" });

function Avatar({ name, type, big }: { name: string; type: string; big?: boolean }) {
  return (
    <span className={`flex shrink-0 items-center justify-center rounded-full font-semibold ${big ? "h-14 w-14 bg-white text-lg text-bordo" : `h-9 w-9 text-xs ${CH[type]?.cls ?? CH.MOCK.cls}`}`}>
      {initials(name)}
    </span>
  );
}

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const b = await getBusiness();
  if (!b) redirect("/app/onboarding");
  await linkOrphanConversations(b.id);

  const q = sp.q?.trim() ?? "";
  const contacts = await db.contact.findMany({
    where: { businessId: b.id, ...(q ? { displayName: { contains: q, mode: "insensitive" as const } } : {}) },
    orderBy: { updatedAt: "desc" },
    take: 200,
    select: { id: true, displayName: true, channelType: true, _count: { select: { notes: true } } },
  });
  const selectedId = sp.k ?? null;
  const c = selectedId
    ? await db.contact.findFirst({
        where: { id: selectedId, businessId: b.id },
        include: { notes: { orderBy: { createdAt: "desc" } }, conversations: { select: { id: true, createdAt: true } } },
      })
    : null;

  let stats: { inbound: number; avg: number | null; first: Date | null } | null = null;
  if (c) {
    const convIds = c.conversations.map((x) => x.id);
    const [inbound, rated] = await Promise.all([
      db.message.count({ where: { conversationId: { in: convIds }, direction: "INBOUND" } }),
      db.message.aggregate({ where: { conversationId: { in: convIds }, rating: { not: null } }, _avg: { rating: true } }),
    ]);
    const first = c.conversations.reduce<Date | null>((m, x) => (!m || x.createdAt < m ? x.createdAt : m), null);
    stats = { inbound, avg: rated._avg.rating, first };
  }
  const style = [...(c?.notes.filter((n) => n.kind === "STYLE") ?? [])].reverse();
  const likes = c?.notes.filter((n) => n.kind !== "STYLE") ?? [];

  return (
    <div className="space-y-6">
      <PageHead kicker="Kişiler" title="Müşterilerini tanı" sub="Çırağın her müşteri hakkında öğrendikleri. Taslak yazarken bunları kullanır." />

      <div className="grid gap-4 lg:grid-cols-[300px_minmax(0,1fr)]">
        <aside className={`card min-w-0 p-2.5 ${c ? "hidden lg:block" : ""}`}>
          <form className="mb-2" action="/app/kisiler">
            <input name="q" defaultValue={q} placeholder="Kişi ara…" className="field !rounded-full !bg-paper !py-2.5" aria-label="Kişi ara" />
          </form>
          {contacts.length === 0 ? (
            <div className="p-4">
              <p className="font-medium">{q ? "Bu adla kişi yok" : "Henüz kişi yok"}</p>
              <p className="mt-1 text-sm text-soft">Size yazan herkes burada otomatik olarak listelenir.</p>
            </div>
          ) : (
            <ul>
              {contacts.map((p) => (
                <li key={p.id}>
                  <Link
                    href={`/app/kisiler?k=${p.id}${q ? `&q=${encodeURIComponent(q)}` : ""}`}
                    className={`flex items-center gap-3 rounded-2xl p-2.5 ${p.id === c?.id ? "bg-paper ring-1 ring-line" : "hover:bg-paper/70"}`}
                  >
                    <Avatar name={p.displayName} type={p.channelType} />
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold">{p.displayName}</span>
                      <span className="block text-xs text-soft">
                        {CH[p.channelType]?.name ?? p.channelType} · {p._count.notes ? `${p._count.notes} not` : "henüz not yok"}
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </aside>

        {!c ? (
          <div className="card hidden items-center justify-center p-10 text-center lg:flex">
            <div>
              <p className="font-medium">Bir kişi seçin</p>
              <p className="mt-1 text-sm text-soft">Çırağın o kişi hakkında öğrendikleri burada görünür.</p>
            </div>
          </div>
        ) : (
          <div className="min-w-0 space-y-4">
            <Link href={`/app/kisiler${q ? `?q=${encodeURIComponent(q)}` : ""}`} className="btn btn-quiet !px-3 !py-1.5 lg:hidden">← Kişiler</Link>

            <section className="leather relative isolate overflow-hidden rounded-[22px] p-5 text-white sm:p-6">
              <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-br from-black/10 to-black/50" />
              <div className="flex flex-wrap items-center gap-4">
                <Avatar name={c.displayName} type={c.channelType} big />
                <div className="min-w-0">
                  <h2 className="h-section truncate text-[26px] !tracking-[-0.03em]">{c.displayName}</h2>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    <span className="chip bg-white/12 text-white ring-1 ring-white/20">{CH[c.channelType]?.name ?? c.channelType}</span>
                    {stats && stats.inbound >= 5 && <span className="chip bg-white/12 text-white ring-1 ring-white/20">Düzenli yazıyor</span>}
                  </div>
                </div>
                {stats && (
                  <dl className="flex w-full justify-between gap-6 sm:ml-auto sm:w-auto sm:justify-end sm:text-right">
                    <div className="flex flex-col-reverse"><dt className="text-[11.5px] text-white/70">mesaj</dt><dd className="h-section text-[22px]">{stats.inbound}</dd></div>
                    {stats.avg != null && <div className="flex flex-col-reverse"><dt className="text-[11.5px] text-white/70">ort. puan</dt><dd className="h-section text-[22px]">{stats.avg.toLocaleString("tr-TR", { maximumFractionDigits: 1 })}★</dd></div>}
                    {stats.first && <div className="flex flex-col-reverse"><dt className="text-[11.5px] text-white/70">ilk temas</dt><dd className="h-section text-[22px] capitalize">{month(stats.first).split(" ")[0]}</dd></div>}
                  </dl>
                )}
              </div>
            </section>

            {sp.durum === "silindi" && <p className="rounded-2xl bg-ok-bg px-4 py-3 text-sm text-ok">Hafıza silindi. Çırak bundan sonraki mesajlardan yeniden öğrenir.</p>}
            {sp.hata === "bos" && <p className="rounded-2xl bg-[#fdecea] px-4 py-3 text-sm text-red-ink">Not boş olamaz.</p>}

            <div className="grid gap-4 md:grid-cols-2">
              <section className="card p-5">
                <h3 className="text-[15px] font-semibold tracking-[-0.02em]">Nasıl cevap sever</h3>
                {style.length ? (
                  <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
                    {style.map((n) => (
                      <div key={n.id} className="contents">
                        <dt className="text-soft">{n.label ?? "Tarz"}</dt>
                        <dd className="font-medium">{n.text}</dd>
                      </div>
                    ))}
                  </dl>
                ) : (
                  <p className="mt-2 text-sm text-soft">Henüz bilinmiyor. Birkaç mesajdan sonra çırak hitap ve uzunluk tercihini öğrenir.</p>
                )}
              </section>
              <section className="card p-5">
                <h3 className="text-[15px] font-semibold tracking-[-0.02em]">Sever ve istemez</h3>
                {likes.length ? (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {likes.map((n) => (
                      <span
                        key={n.id}
                        className={`chip !py-1 !text-[12.5px] ring-1 ${n.kind === "LIKE" ? "bg-ok-bg text-ok ring-ok/20" : n.kind === "DISLIKE" ? "bg-[#fdecea] text-red-ink ring-red/20" : "bg-warn-bg text-warn ring-warn/25"}`}
                      >
                        {n.text}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="mt-2 text-sm text-soft">Henüz not yok.</p>
                )}
              </section>
            </div>

            <section className="card p-5">
              <h3 className="text-[15px] font-semibold tracking-[-0.02em]">Çırak ne zaman ne öğrendi</h3>
              {c.notes.length ? (
                <ol className="relative mt-4 space-y-4 before:absolute before:bottom-1.5 before:left-[5px] before:top-1.5 before:w-0.5 before:bg-line">
                  {c.notes.map((n) => (
                    <li key={n.id} className="relative flex gap-3 pl-6 text-sm">
                      <span aria-hidden className="absolute left-0 top-1 h-3 w-3 rounded-full border-2 border-red bg-card" />
                      <div className="min-w-0 flex-1">
                        <p>
                          <span className="text-soft">{n.kind === "STYLE" && n.label ? n.label : KIND_LABEL[n.kind]}:</span> {n.text}
                          {n.evidence && n.origin === "AI" && <span className="text-soft"> · {n.evidence}</span>}
                        </p>
                        <p className="mt-0.5 text-xs text-mute">{day(n.createdAt)} · {n.origin === "AI" ? "Çırak öğrendi" : "Sen ekledin"}</p>
                      </div>
                      <form action={deleteContactNote}>
                        <input type="hidden" name="contactId" value={c.id} />
                        <input type="hidden" name="noteId" value={n.id} />
                        <button className="text-xs text-mute hover:text-red-ink" aria-label={`Notu sil: ${n.text}`}>Sil</button>
                      </form>
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="mt-2 text-sm text-soft">Henüz bir şey öğrenmedi. Bu kişi yazdıkça notlar burada birikir.</p>
              )}

              <div className="mt-5 flex flex-wrap items-start gap-2">
                <details className="group w-full sm:w-auto">
                  <summary className="btn btn-ghost !px-3.5 !py-1.5 text-[13px] list-none cursor-pointer">+ Not ekle</summary>
                  <form action={addContactNote} className="mt-3 grid gap-2 rounded-2xl bg-paper p-3 sm:w-[420px]">
                    <input type="hidden" name="contactId" value={c.id} />
                    <select name="kind" className="field" aria-label="Not türü" defaultValue="LIKE">
                      <option value="LIKE">Sever</option>
                      <option value="DISLIKE">İstemez</option>
                      <option value="STYLE">Nasıl cevap sever</option>
                      <option value="CAUTION">Dikkat</option>
                    </select>
                    <input name="label" className="field" placeholder="Başlık (yalnız tarz için, örn. Hitap)" maxLength={30} />
                    <input name="text" className="field" placeholder="Örn. Cam kenarı masa" maxLength={120} required />
                    <button className="btn btn-ink justify-self-start">Ekle</button>
                  </form>
                </details>
                {c.notes.length > 0 && sp.sil !== "sor" && (
                  <Link href={`/app/kisiler?k=${c.id}&sil=sor`} className="btn btn-ghost !px-3.5 !py-1.5 text-[13px] text-red-ink">Hafızayı sil</Link>
                )}
              </div>
              {sp.sil === "sor" && (
                <form action={clearContactMemory} className="mt-3 flex flex-wrap items-center gap-2 rounded-2xl bg-[#fdecea] p-3 text-sm text-red-ink">
                  <input type="hidden" name="contactId" value={c.id} />
                  <input type="hidden" name="onay" value="evet" />
                  <span className="flex-1">{c.displayName} hakkındaki tüm notlar silinsin mi? Geri alınamaz.</span>
                  <Link href={`/app/kisiler?k=${c.id}`} className="btn btn-ghost !py-1.5">Vazgeç</Link>
                  <button className="btn !bg-red-ink !py-1.5 text-white">Evet, sil</button>
                </form>
              )}
            </section>
          </div>
        )}
      </div>
    </div>
  );
}
