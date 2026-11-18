"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { DraftPanel, type TaskInfo } from "./draft-panel";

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
type Detail = { id: string; contactName: string; subject: string | null; channel: Conv["channel"]; channelLabel: string; messages: Msg[] };

const POLL_MS = 4000;
const SEEN_KEY = "perseus-inbox-seen";

const channelMeta = {
  GOOGLE: { icon: "G", cls: "bg-blue-100 text-blue-700", name: "Google" },
  INSTAGRAM: { icon: "IG", cls: "bg-pink-100 text-pink-700", name: "Instagram" },
  WHATSAPP: { icon: "WA", cls: "bg-green-100 text-green-700", name: "WhatsApp" },
  MOCK: { icon: "D", cls: "bg-neutral-200 text-neutral-700", name: "Demo" },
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
    <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold ${m.cls}`} title={m.name}>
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
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm text-neutral-600">
          {unreadCount > 0 ? `${unreadCount} okunmamış konuşma` : "Okunmamış konuşma yok"}
        </span>
        <button onClick={fake} className="ml-auto rounded-md border border-neutral-300 bg-white px-3 py-1.5 text-sm hover:bg-neutral-100">
          + Sahte mesaj üret
        </button>
      </div>

      <div className="grid h-[calc(100dvh-11rem)] min-h-[420px] overflow-hidden rounded-lg border border-neutral-200 bg-white lg:grid-cols-[300px_1fr_300px]">
        {/* Sol: liste */}
        <aside className={`min-h-0 overflow-y-auto border-neutral-200 lg:block lg:border-r ${activeId ? "hidden" : "block"}`}>
          {!loaded && <p className="p-4 text-sm text-neutral-500">Yükleniyor...</p>}
          {loaded && convs.length === 0 && (
            <p className="p-4 text-sm text-neutral-500">Henüz konuşma yok. &quot;Sahte mesaj üret&quot; ile deneyin.</p>
          )}
          <ul>
            {convs.map((c) => {
              const unread = isUnread(c);
              return (
                <li key={c.id}>
                  <button
                    onClick={() => open(c.id)}
                    className={`flex w-full items-start gap-3 border-b border-neutral-100 px-3 py-3 text-left hover:bg-neutral-50 ${c.id === activeId ? "bg-neutral-100" : ""}`}
                  >
                    <ChannelIcon c={c.channel} />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center justify-between gap-2">
                        <span className={`truncate text-sm ${unread ? "font-bold" : "font-medium"}`}>{c.contactName}</span>
                        <span className="shrink-0 text-xs text-neutral-400">{time(c.lastMessageAt)}</span>
                      </span>
                      <span className="block truncate text-xs text-neutral-500">{c.subject ?? c.channelLabel}</span>
                      <span className={`block truncate text-sm ${unread ? "text-neutral-900" : "text-neutral-500"}`}>
                        {c.lastDirection === "OUTBOUND" ? "Siz: " : ""}
                        {c.preview}
                      </span>
                    </span>
                    {unread && <span className="mt-2 h-2.5 w-2.5 shrink-0 rounded-full bg-blue-600" aria-label="okunmamış" />}
                  </button>
                </li>
              );
            })}
          </ul>
        </aside>

        {/* Orta: sohbet */}
        <section className={`min-h-0 min-w-0 flex-col lg:flex ${activeId ? "flex" : "hidden"}`}>
          {!activeId ? (
            <div className="flex flex-1 items-center justify-center p-6 text-sm text-neutral-500">Bir konuşma seçin</div>
          ) : (
            <>
              <header className="flex items-center gap-2 border-b border-neutral-200 px-3 py-2">
                <button onClick={() => setActiveId(null)} className="rounded-md px-2 py-1 text-sm hover:bg-neutral-100 lg:hidden">
                  &larr; Geri
                </button>
                {detail && <ChannelIcon c={detail.channel} />}
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">{detail?.contactName ?? "..."}</p>
                  <p className="truncate text-xs text-neutral-500">{detail?.subject ?? detail?.channelLabel}</p>
                </div>
              </header>
              <div className="min-h-0 flex-1 space-y-2 overflow-y-auto bg-neutral-50 p-3">
                {detail?.messages.map((m) => {
                  const out = m.direction === "OUTBOUND";
                  return (
                    <div key={m.id} className={`flex ${out ? "justify-end" : "justify-start"}`}>
                      <div className={`max-w-[85%] rounded-2xl px-3 py-2 text-sm ${out ? "bg-blue-600 text-white" : "border border-neutral-200 bg-white"}`}>
                        {m.rating != null && (
                          <p className="mb-1 text-xs" aria-label={`${m.rating} yildiz`}>
                            {"★".repeat(m.rating)}
                            {"☆".repeat(5 - m.rating)}
                          </p>
                        )}
                        <p className="whitespace-pre-wrap break-words">{m.body}</p>
                        <p className={`mt-1 text-[10px] ${out ? "text-blue-100" : "text-neutral-400"}`}>{time(m.createdAt)}</p>
                      </div>
                    </div>
                  );
                })}
                <div ref={endRef} />
              </div>
              <div className="max-h-[45%] shrink-0 overflow-y-auto border-t border-neutral-200 bg-white p-3 lg:hidden">
                <DraftPanel task={task} onDecided={onDecided} />
              </div>
              <form onSubmit={send} className="border-t border-neutral-200 p-2">
                {error && <p className="mb-1 text-xs text-red-600">{error}</p>}
                <div className="flex gap-2">
                  <input
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    placeholder="Yanıt yazın..."
                    maxLength={4000}
                    className="min-w-0 flex-1 rounded-md border border-neutral-300 px-3 py-2 text-sm"
                  />
                  <button
                    disabled={sending || !text.trim()}
                    className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
                  >
                    Gonder
                  </button>
                </div>
              </form>
            </>
          )}
        </section>

        {/* Sağ: ajan taslak paneli */}
        <aside className="hidden min-h-0 overflow-y-auto border-l border-neutral-200 p-4 lg:block">
          {activeId ? (
            <DraftPanel task={task} onDecided={onDecided} />
          ) : (
            <>
              <h2 className="text-sm font-semibold">Ajan taslağı</h2>
              <p className="mt-2 text-sm text-neutral-500">Bir konuşma seçin; ajanın hazırladığı taslak burada görünür.</p>
            </>
          )}
        </aside>
      </div>
    </div>
  );
}
