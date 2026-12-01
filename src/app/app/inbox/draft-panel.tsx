"use client";

import { useState } from "react";

export type TaskInfo = {
  id: string;
  status: "SUGGESTED" | "DRAFTED" | "PENDING_APPROVAL" | "DONE" | "FAILED";
  draft: string | null;
  note: string | null;
  levelAtTime: number;
  currentLevel: number;
  approval: "PENDING" | "APPROVED" | "REJECTED" | null;
  createdAt: string;
};

const LEVEL = ["", "İzler", "Hazırlar", "Yapar", "Yürütür"];

/** Çırak taslak paneli: seviye 1 öneri, seviye 2+ düzenle/onayla/reddet. */
function DraftBody({
  task,
  onDecided,
}: {
  task: TaskInfo | null;
  onDecided: (r: { action: "approve" | "reject"; sent: boolean; body: string }) => void;
}) {
  const [text, setText] = useState(task?.draft ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const taskDraft = task?.draft ?? "";

  if (!task) {
    return (
      <div>
        <h2 className="text-[15px] font-semibold tracking-[-0.02em]">Çırak taslağı</h2>
        <p className="mt-2 text-sm text-soft">
          Bu konuşma için henüz taslak yok. Yeni bir mesaj geldiğinde çırak burada taslak hazırlar.
        </p>
      </div>
    );
  }

  const open =
    task.status === "SUGGESTED" || task.status === "PENDING_APPROVAL" || (task.status === "FAILED" && task.approval === "PENDING");
  const suggestOnly = task.levelAtTime <= 1;

  async function decide(action: "approve" | "reject") {
    if (!task || busy) return;
    setBusy(true);
    setError(null);
    try {
      const r = await fetch(`/api/inbox/tasks/${task.id}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action, body: action === "approve" ? text : undefined }),
      });
      const j = await r.json().catch(() => null);
      if (!r.ok) setError(j?.error ?? "İşlem başarısız");
      else onDecided({ action, sent: !!j.sent, body: j.body ?? text });
    } finally {
      setBusy(false);
    }
  }

  const badge =
    task.status === "DONE" && task.approval === "REJECTED"
      ? { t: "Reddedildi", c: "bg-red/10 text-red-ink" }
      : task.status === "DONE"
        ? { t: task.approval ? "Onaylandı" : "Otomatik gönderildi", c: "bg-ok-bg text-ok" }
        : task.status === "FAILED"
          ? { t: "Hata", c: "bg-red/10 text-red-ink" }
          : suggestOnly
            ? { t: "Öneri", c: "bg-paper-2 text-ink" }
            : { t: "Onay bekliyor", c: "bg-red text-white" };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-[15px] font-semibold tracking-[-0.02em]">Çırak taslağı</h2>
        <span className={`chip ${badge.c}`}>{badge.t}</span>
      </div>
      <p className="meta">
        Seviye {task.levelAtTime} &middot; {LEVEL[task.levelAtTime] ?? ""} &middot; sizin üslubunuzla
      </p>

      {open ? (
        <>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={6}
            maxLength={4000}
            aria-label="Taslak metni"
            className="field min-h-40 resize-y !rounded-2xl !bg-white !p-3.5 !text-[15px] leading-relaxed !shadow-[inset_0_0_0_1px_rgba(232,70,60,.35)]"
          />
          {task.status === "FAILED" && task.note && <p className="text-xs text-red-ink">{task.note}</p>}
          {error && <p className="text-xs text-red-ink">{error}</p>}
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => decide("approve")}
              disabled={busy || !text.trim()}
              className="btn btn-primary"
            >
              {suggestOnly ? "Yanıt kutusuna al" : text.trim() !== taskDraft.trim() ? "Düzenle ve gönder" : "Onayla ve gönder"}
            </button>
            <button
              onClick={() => decide("reject")}
              disabled={busy}
              className="btn btn-ghost"
            >
              {suggestOnly ? "Yok say" : "Reddet"}
            </button>
          </div>
          {suggestOnly && (
            <p className="text-xs text-soft">Seviye 1: çırak hiçbir şey göndermez. Metni yanıt kutusuna alıp kendiniz gönderirsiniz.</p>
          )}
        </>
      ) : (
        <>
          {task.draft && <p className="whitespace-pre-wrap break-words rounded-2xl bg-white p-3.5 text-[15px] shadow-[0_0_0_1px_var(--line)]">{task.draft}</p>}
          {task.note && <p className="text-xs text-soft">{task.note}</p>}
        </>
      )}
    </div>
  );
}

export function DraftPanel(props: Parameters<typeof DraftBody>[0]) {
  // Yeni taslak gelince editor sifirlansin diye anahtar: gorev + taslak metni
  return <DraftBody key={`${props.task?.id ?? "-"}:${props.task?.draft ?? ""}`} {...props} />;
}
