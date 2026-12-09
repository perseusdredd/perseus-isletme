"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { DraftPanel, type TaskInfo } from "./draft-panel";
import { PageHead } from "@/components/app/ui";

type Conv = {
  id: string;
  contactName: string;
  subject: string | null;
  channel: "MOCK" | "INSTAGRAM" | "GOOGLE" | "WHATSAPP";
  channelLabel: string;
  lastMessageAt: string;
  preview: string;
  lastDirection: "INBOUND" | "OUTBOUND" | null;
  lastInboundAt: string | null;
  rating: number | null;
};
type Msg = {
  id: string;
  direction: "INBOUND" | "OUTBOUND";
  status: string;
  body: string;
  rating: number | null;
  createdAt: string;
};
type Detail = { id: string; contactId?: string; noteCount?: number; contactName: string; subject: string | null; channel: Conv["channel"]; channelLabel: string; messages: Msg[] };

const POLL_MS = 4000;
const SEEN_KEY = "perseus-inbox-seen";

const channelMeta = {
  GOOGLE: { icon: "G", cls: "bg-[#e8f0fe] text-[#1a56c4]", name: "Google" },
  INSTAGRAM: { icon: "IG", cls: "bg-[#fbe7ef] text-[#a11d55]", name: "Instagram" },
  WHATSAPP: { icon: "WA", cls: "bg-ok-bg text-ok", name: "WhatsApp" },
  MOCK: { icon: "D", cls: "bg-paper-2 text-soft", name: "Demo" },
} as const;

function loadSeen(): Record<string, string> {
  try {
    return JSON.parse(localStorage.getItem(SEEN_KEY) ?? "{}");
  } catch {
    return {};
  }
}
function saveSeen(s: Record<string, string>) {
  try {
    localStorage.setItem(SEEN_KEY, JSON.stringify(s));
  } catch {}
}

function ChannelIcon({ c }: { c: Conv["channel"] }) {
  const m = channelMeta[c];
  return (
    <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold ${m.cls}`} title={m.name}>
      {m.icon}
    </span>
  );
}

const time = (iso: string) =>
  new Date(iso).toLocaleString("tr-TR", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });

export function InboxClient() {
  const [convs, setConvs] = useState<Conv[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [detail, setDetail] = useState<Detail | null>(null);
  const [task, setTask] = useState<TaskInfo | null>(null);
  const [seen, setSeen] = useState<Record<string, string>>(() => (typeof window === "undefined" ? {} : loadSeen()));
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const activeRef = useRef<string | null>(null);
  useEffect(() => {
    activeRef.current = activeId;
  }, [activeId]);

  const markSeen = useCallback((id: string) => {
    setSeen((prev) => {
      const next = { ...prev, [id]: new Date().toISOString() };
      saveSeen(next);
      return next;
    });
  }, []);

  const refresh = useCallback(async () => {
    try {
      const r = await fetch("/api/inbox/conversations", { cache: "no-store" });
      if (r.ok) setConvs((await r.json()).conversations);
      const id = activeRef.current;
      if (id) {
        const d = await fetch(`/api/inbox/conversations/${id}`, { cache: "no-store" });
        if (d.ok && activeRef.current === id) {
          setDetail(await d.json());
          markSeen(id);
        }
        const t = await fetch(`/api/inbox/tasks?conversationId=${encodeURIComponent(id)}`, { cache: "no-store" });
        if (t.ok && activeRef.current === id) setTask((await t.json()).task ?? null);
      }
    } catch {
      /* ag hatasi: sonraki turda tekrar dener */
    } finally {
      setLoaded(true);
    }
  }, [markSeen]);

  useEffect(() => {
    const first = setTimeout(refresh, 0);
    const t = setInterval(() => {
      if (!document.hidden) refresh();
    }, POLL_MS);
    return () => {
      clearTimeout(first);
      clearInterval(t);
    };
  }, [refresh]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [detail?.messages.length, activeId]);

  const open = (id: string) => {
    setActiveId(id);
    setDetail(null);
    setTask(null);
    setError(null);
    markSeen(id);
    activeRef.current = id;
    refresh();
  };

  const isUnread = (c: Conv) =>
    c.id !== activeId && !!c.lastInboundAt && (!seen[c.id] || new Date(c.lastInboundAt) > new Date(seen[c.id]));
  const unreadCount = convs.filter(isUnread).length;

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (!activeId || !text.trim() || sending) return;
    setSending(true);
    setError(null);
    try {
      const r = await fetch("/api/inbox/send", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ conversationId: activeId, body: text }),
      });
      if (!r.ok) setError((await r.json().catch(() => null))?.error ?? "Gönderilemedi");
      else {
        setText("");
        await refresh();
      }
    } finally {
      setSending(false);
    }
  }

  function onDecided(r: { action: "approve" | "reject"; sent: boolean; body: string }) {
    // Seviye 1: ajan gondermez, metin yanit kutusuna alinir
    if (r.action === "approve" && !r.sent) setText(r.body);
    refresh();
  }

  async function fake() {
    await fetch("/api/inbox/mock", { method: "POST" });
    refresh();
  }

  return (
    <div className="space-y-5">
      <PageHead
        kicker="Gelen kutusu"
        title="Mesajlar ve yorumlar"
        sub={unreadCount > 0 ? `${unreadCount} okunmamış konuşma var.` : "Okunmamış konuşma yok."}
        actions={
          <button onClick={fake} className="btn btn-ghost">
            + Deneme mesajı üret
          </button>
        }
      />

      <div className="card grid h-[calc(100dvh-13rem)] min-h-[460px] overflow-hidden lg:h-[calc(100dvh-12rem)] lg:grid-cols-[300px_minmax(0,1fr)_340px]">
        {/* Sol: liste */}
        <aside className={`min-h-0 overflow-y-auto border-line lg:block lg:border-r ${activeId ? "hidden" : "block"}`}>
          {!loaded && <p className="p-5 text-sm text-soft">Yükleniyor…</p>}
          {loaded && convs.length === 0 && (
            <div className="p-6">
              <p className="font-medium">Henüz konuşma yok</p>
              <p className="mt-1 text-sm text-soft">Kanal bağlayın ya da &quot;Deneme mesajı üret&quot; ile çırağı deneyin.</p>
            </div>
          )}
          <ul className="p-2">
            {convs.map((c) => {
              const unread = isUnread(c);
              const active = c.id === activeId;
              return (
                <li key={c.id}>
                  <button
                    onClick={() => open(c.id)}
                    className={`flex w-full items-start gap-3 rounded-xl px-3 py-3 text-left transition-colors ${active ? "bg-paper ring-1 ring-line" : "hover:bg-paper/70"}`}
                  >
                    <ChannelIcon c={c.channel} />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center justify-between gap-2">
                        <span className={`truncate text-sm ${unread ? "font-semibold" : "font-medium"}`}>{c.contactName}</span>
                        <span className="shrink-0 text-[11px] text-mute">{time(c.lastMessageAt)}</span>
                      </span>
                      <span className="block truncate text-xs text-soft">
                        {c.rating != null ? `${"★".repeat(c.rating)} · ` : ""}
                        {c.subject ?? c.channelLabel}
                      </span>
                      <span className={`mt-0.5 block truncate text-sm ${unread ? "text-ink" : "text-soft"}`}>
                        {c.lastDirection === "OUTBOUND" ? "Siz: " : ""}
                        {c.preview}
                      </span>
                    </span>
                    {unread && <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-red" aria-label="okunmamış" />}
                  </button>
                </li>
              );
            })}
          </ul>
        </aside>

        {/* Orta: sohbet */}
        <section className={`min-h-0 min-w-0 flex-col lg:flex ${activeId ? "flex" : "hidden"}`}>
          {!activeId ? (
            <div className="flex flex-1 flex-col items-center justify-center p-6 text-center">
              <p className="font-medium">Bir konuşma seçin</p>
              <p className="mt-1 text-sm text-soft">Mesaj ve çırağın taslağı burada açılır.</p>
            </div>
          ) : (
            <>
              <header className="flex items-center gap-3 border-b border-line px-4 py-3">
                <button onClick={() => setActiveId(null)} className="btn btn-quiet !px-2.5 !py-1.5 lg:hidden" aria-label="Listeye dön">
                  &larr;
                </button>
                {detail && <ChannelIcon c={detail.channel} />}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[15px] font-semibold tracking-[-0.02em]">{detail?.contactName ?? "…"}</p>
                  <p className="truncate text-xs text-soft">{detail?.subject ?? detail?.channelLabel}</p>
                </div>
                {detail?.contactId && (
                  <Link href={`/app/kisiler?k=${detail.contactId}`} className="btn btn-ghost !px-3 !py-1.5 shrink-0 text-[13px]">
                    Kişi kartı{detail.noteCount ? ` · ${detail.noteCount} not` : ""}
                  </Link>
                )}
              </header>
              <div className="min-h-0 flex-1 space-y-2.5 overflow-y-auto bg-paper/60 p-4">
                {detail?.messages.map((m) => {
                  const out = m.direction === "OUTBOUND";
                  return (
                    <div key={m.id} className={`flex ${out ? "justify-end" : "justify-start"}`}>
                      <div className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-[15px] ${out ? "rounded-br-md bg-bordo text-white" : "rounded-bl-md bg-white shadow-[0_0_0_1px_var(--line)]"}`}>
                        {m.rating != null && (
                          <p className="mb-1 text-xs text-red" aria-label={`${m.rating} yıldız`}>
                            {"★".repeat(m.rating)}
                            <span className={out ? "text-white/30" : "text-paper-2"}>{"★".repeat(5 - m.rating)}</span>
                          </p>
                        )}
                        <p className="whitespace-pre-wrap break-words">{m.body}</p>
                        <p className={`mt-1 text-[10px] ${out ? "text-white/60" : "text-mute"}`}>{time(m.createdAt)}</p>
                      </div>
                    </div>
                  );
                })}
                <div ref={endRef} />
              </div>
              <div className="max-h-[48%] shrink-0 overflow-y-auto border-t border-line bg-white p-4 lg:hidden">
                <DraftPanel task={task} onDecided={onDecided} />
              </div>
              <form onSubmit={send} className="border-t border-line bg-white p-3">
                {error && <p className="mb-1.5 text-xs text-red-ink">{error}</p>}
                <div className="flex gap-2">
                  <input
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    placeholder="Yanıt yazın…"
                    maxLength={4000}
                    aria-label="Yanıt"
                    className="field min-w-0 flex-1 !rounded-full !py-2.5 !text-[15px]"
                  />
                  <button disabled={sending || !text.trim()} className="btn btn-ink">
                    Gönder
                  </button>
                </div>
              </form>
            </>
          )}
        </section>

        {/* Sağ: çırak taslağı */}
        <aside className="hidden min-h-0 overflow-y-auto border-l border-line bg-paper/40 p-5 lg:block">
          {activeId ? (
            <DraftPanel task={task} onDecided={onDecided} />
          ) : (
            <>
              <h2 className="text-[15px] font-semibold tracking-[-0.02em]">Çırak taslağı</h2>
              <p className="mt-2 text-sm text-soft">Bir konuşma seçin, çırağın hazırladığı taslak burada görünür.</p>
            </>
          )}
        </aside>
      </div>
    </div>
  );
}
