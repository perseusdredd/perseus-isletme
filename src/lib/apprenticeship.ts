/**
 * Ciraklik (apprenticeship) kurallari. Saf fonksiyonlar: veritabani veya ag yok, kolay test edilir.
 *
 * Seviye 1 Izler    : oneri uretir, hicbir sey gondermez
 * Seviye 2 Hazirlar : taslak hazirlar, esnaf onaylayinca gider
 * Seviye 3 Yapar    : kurali belli isleri otomatik yapar
 * Seviye 4 Yurutur  : daha genis kurallarla yurutur, haftalik rapor denetimiyle
 */

export type ModuleKind = "REVIEWS" | "SOCIAL" | "ADS";
export type ChannelKind = "MOCK" | "INSTAGRAM" | "GOOGLE" | "WHATSAPP";
export type Outcome = "approved" | "rejected" | "failed";
export type ActionPlan = "suggest" | "approval" | "auto";

export const LEVEL_NAMES: Record<number, string> = { 1: "İzler", 2: "Hazırlar", 3: "Yapar", 4: "Yürütür" };
export const LEVEL_HINTS: Record<number, string> = {
  1: "Öneri üretir, hiçbir şey göndermez.",
  2: "Taslak hazırlar, siz onaylayınca gönderilir.",
  3: "Kuralı belli işleri kendisi yapar, gerisini onaya sunar.",
  4: "Geniş kurallarla yürütür, haftalık rapor denetimiyle.",
};

export const WINDOW = 10; // son kac sonuc degerlendirilir
export const MIN_PROMOTE = 10; // yukselme onerisi icin en az sonuc
export const PROMOTE_RATE = 0.9; // onay orani esigi
export const MIN_DEMOTE = 5; // dusme icin en az sonuc
export const DEMOTE_BAD_RATE = 0.4; // reddedilen+hata orani esigi

export function maxLevelFor(type: ModuleKind): number {
  return type === "ADS" ? 2 : 4;
}

export function levelName(level: number): string {
  return LEVEL_NAMES[level] ?? `Seviye ${level}`;
}

export function clampLevel(type: ModuleKind, level: number): number {
  const n = Number.isFinite(level) ? Math.trunc(level) : 1;
  return Math.max(1, Math.min(maxLevelFor(type), n));
}

export type MessageCtx = {
  channel: ChannelKind;
  rating?: number | null;
  body: string;
};

const SENSITIVE = [
  "iade", "avukat", "dava", "tuketici", "zehir", "hasta", "polis", "sikayet", "rezalet",
  "dolandir", "mahkeme", "saglik", "alerji", "yarali", "kazik",
];
const THANKS = /^(tesekkur|tesekkurler|sagol|sag ol|eyvallah|super|harika|mukemmel|merci|thanks?)[\s.!]*$/;

const TR_MAP: Record<string, string> = {
  "ç": "c", "ğ": "g", "ı": "i", "ö": "o", "ş": "s", "ü": "u",
};

function normalize(s: string): string {
  return s
    .toLocaleLowerCase("tr-TR")
    .replace(/[çğıöşü]/g, (c) => TR_MAP[c])
    .replace(/̇/g, "");
}

export function isSensitive(body: string): boolean {
  const t = normalize(body);
  return SENSITIVE.some((w) => t.includes(w));
}

/** Bu mesaj icin otomatik gonderim kurali (seviye 3-4) saglaniyor mu? */
export function matchesAutoRule(level: number, m: MessageCtx): boolean {
  if (level < 3) return false;
  if (isSensitive(m.body)) return false;
  const rating = m.rating ?? null;
  if (rating != null) {
    // Yorum: seviye 3'te 4-5 yildiz, seviye 4'te 3-5 yildiz
    return rating >= (level >= 4 ? 3 : 4);
  }
  // Puansiz mesaj (DM): yalnizca seviye 4'te ve sadece tesekkur/selam turu mesajlar
  return level >= 4 && THANKS.test(normalize(m.body.trim()));
}

/** Seviyeye gore ajanin ne yapacagi. */
export function planAction(level: number, m: MessageCtx): ActionPlan {
  if (level <= 1) return "suggest";
  if (level === 2) return "approval";
  return matchesAutoRule(level, m) ? "auto" : "approval";
}

export type LevelDecision =
  | { kind: "none"; reason: string }
  | { kind: "demote"; toLevel: number; reason: string }
  | { kind: "promote"; toLevel: number; reason: string };

export type EvalInput = {
  type: ModuleKind;
  level: number;
  /** Son seviye degisikliginden bu yana sonuclar, eskiden yeniye. */
  outcomes: Outcome[];
  /** Seviye 4'e cikmak icin son haftalik rapor denetlendi mi? */
  reportReviewed?: boolean;
};

export function rates(outcomes: Outcome[]) {
  const recent = outcomes.slice(-WINDOW);
  const n = recent.length;
  const approved = recent.filter((o) => o === "approved").length;
  const rejected = recent.filter((o) => o === "rejected").length;
  const failed = recent.filter((o) => o === "failed").length;
  return {
    n,
    approved,
    rejected,
    failed,
    approvalRate: n ? approved / n : 0,
    badRate: n ? (rejected + failed) / n : 0,
  };
}

const pct = (x: number) => `%${Math.round(x * 100)}`;

/** Dusme zorunludur (otomatik), yukselme yalnizca oneridir (esnaf onaylayinca atlar). */
export function evaluateLevel(input: EvalInput): LevelDecision {
  const level = clampLevel(input.type, input.level);
  const r = rates(input.outcomes);

  if (level > 1 && r.n >= MIN_DEMOTE && r.badRate >= DEMOTE_BAD_RATE) {
    return {
      kind: "demote",
      toLevel: level - 1,
      reason: `Son ${r.n} işin ${r.rejected + r.failed} tanesi reddedildi veya hata verdi (${pct(r.badRate)}). Bir basamak düşürüldü.`,
    };
  }

  const max = maxLevelFor(input.type);
  if (level < max && r.n >= MIN_PROMOTE && r.approvalRate >= PROMOTE_RATE) {
    if (level + 1 >= 4 && !input.reportReviewed) {
      return { kind: "none", reason: "Seviye 4 için önce haftalık raporu denetleyin." };
    }
    return {
      kind: "promote",
      toLevel: level + 1,
      reason: `Son ${r.n} işin ${r.approved} tanesi onaylandı (${pct(r.approvalRate)}). ${levelName(level + 1)} seviyesine geçmeye hazır.`,
    };
  }

  if (r.n < MIN_DEMOTE) return { kind: "none", reason: `Henüz yeterli veri yok (${r.n}/${MIN_PROMOTE}).` };
  return { kind: "none", reason: `Onay oranı ${pct(r.approvalRate)}, seviye korunuyor.` };
}

/** Yukselme onerisi kabul edilirken: modul tavanini asmasin. */
export function applyPromotion(type: ModuleKind, level: number): number {
  return clampLevel(type, level + 1);
}
