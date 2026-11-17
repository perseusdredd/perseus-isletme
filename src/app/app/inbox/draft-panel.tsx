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

/** Ajan taslak paneli: seviye 1 öneri, seviye 2+ düzenle/onayla/reddet. */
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
        <h2 className="text-sm font-semibold">Ajan taslağı</h2>
        <p className="mt-2 text-sm text-neutral-500">
          Bu konuşma için henüz taslak yok. Yeni bir mesaj geldiğinde ajan burada taslak hazırlar.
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
      ? { t: "Reddedildi", c: "bg-red-100 text-red-700" }
      : task.status === "DONE"
        ? { t: task.approval ? "Onaylandı" : "Otomatik gönderildi", c: "bg-green-100 text-green-700" }
        : task.status === "FAILED"
          ? { t: "Hata", c: "bg-red-100 text-red-700" }
          : suggestOnly
            ? { t: "Öneri", c: "bg-blue-100 text-blue-700" }
            : { t: "Onay bekliyor", c: "bg-amber-100 text-amber-800" };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-semibold">Ajan taslağı</h2>
        <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${badge.c}`}>{badge.t}</span>
      </div>
      <p className="text-xs text-neutral-500">
        Seviye {task.levelAtTime} &middot; {LEVEL[task.levelAtTime] ?? ""}
      </p>

      {open ? (
        <>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={6}
            maxLength={4000}
            aria-label="Taslak metni"
            className="w-full resize-y rounded-md border border-neutral-300 p-2 text-sm"
          />
          {task.status === "FAILED" && task.note && <p className="text-xs text-red-600">{task.note}</p>}
          {error && <p className="text-xs text-red-600">{error}</p>}
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => decide("approve")}
              disabled={busy || !text.trim()}
              className="rounded-md bg-green-700 px-3 py-2 text-sm font-medium text-white disabled:opacity-50"
            >
              {suggestOnly ? "Yanıt kutusuna al" : text.trim() !== taskDraft.trim() ? "Düzenle ve gönder" : "Onayla ve gönder"}
            </button>
            <button
              onClick={() => decide("reject")}
              disabled={busy}
              className="rounded-md border border-neutral-300 bg-white px-3 py-2 text-sm hover:bg-neutral-100 disabled:opacity-50"
            >
              {suggestOnly ? "Yok say" : "Reddet"}
            </button>
          </div>
          {suggestOnly && (
            <p className="text-xs text-neutral-500">Seviye 1: ajan hiçbir şey göndermez. Metni kendiniz gönderirsiniz.</p>
          )}
        </>
      ) : (
        <>
          {task.draft && <p className="whitespace-pre-wrap break-words rounded-md bg-neutral-50 p-2 text-sm">{task.draft}</p>}
          {task.note && <p className="text-xs text-neutral-500">{task.note}</p>}
        </>
      )}
    </div>
  );
}

export function DraftPanel(props: Parameters<typeof DraftBody>[0]) {
  // Yeni taslak gelince editor sifirlansin diye anahtar: gorev + taslak metni
  return <DraftBody key={`${props.task?.id ?? "-"}:${props.task?.draft ?? ""}`} {...props} />;
}
