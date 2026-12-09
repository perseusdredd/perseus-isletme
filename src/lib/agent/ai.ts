import Anthropic from "@anthropic-ai/sdk";
import { db } from "@/lib/db";
import { decryptSecret } from "@/lib/crypto";

export type KeySource = "SHARED" | "OWN";
export type AiKind = "DRAFT" | "MEMORY";

/** İşletmenin kullanacağı anahtar: kendi anahtarı varsa o, yoksa ortak anahtar. Hiçbiri yoksa null. */
export async function aiKeyFor(businessId: string | undefined): Promise<{ key: string; source: KeySource } | null> {
  if (businessId) {
    const b = await db.business.findUnique({ where: { id: businessId }, select: { aiKeyEnc: true } });
    if (b?.aiKeyEnc) {
      try {
        return { key: decryptSecret(b.aiKeyEnc), source: "OWN" };
      } catch (e) {
        console.error("[ai] işletme anahtarı çözülemedi, ortak anahtara düşüldü:", e instanceof Error ? e.message : e);
      }
    }
  }
  const shared = process.env.ANTHROPIC_API_KEY;
  return shared ? { key: shared, source: "SHARED" } : null;
}

export async function clientFor(businessId: string | undefined) {
  const k = await aiKeyFor(businessId);
  return k ? { client: new Anthropic({ apiKey: k.key }), source: k.source } : null;
}

type Usage = {
  input_tokens?: number | null;
  output_tokens?: number | null;
  cache_read_input_tokens?: number | null;
  cache_creation_input_tokens?: number | null;
};

/** Kullanım kaydı; hata olursa asıl işi bozmaz. */
export async function recordUsage(businessId: string | undefined, kind: AiKind, model: string, source: KeySource, u: Usage | undefined) {
  if (!businessId || !u) return;
  try {
    await db.aiUsage.create({
      data: {
        businessId, kind, model, keySource: source,
        inputTokens: u.input_tokens ?? 0,
        outputTokens: u.output_tokens ?? 0,
        cacheRead: u.cache_read_input_tokens ?? 0,
        cacheWrite: u.cache_creation_input_tokens ?? 0,
      },
    });
  } catch (e) {
    console.error("[ai] kullanım kaydı yazılamadı:", e instanceof Error ? e.message : e);
  }
}

/** Milyon token başına dolar (Anthropic liste fiyatı). Bilinmeyen model için Sonnet fiyatı kullanılır. */
const PRICES: Record<string, { in: number; out: number; cacheRead: number; cacheWrite: number }> = {
  "claude-sonnet-5-5": { in: 2, out: 10, cacheRead: 0.1, cacheWrite: 2.5 },
  "claude-opus-5-5": { in: 4, out: 20, cacheRead: 0.2, cacheWrite: 5 },
  "claude-haiku-5-5": { in: 0.1, out: 0.5, cacheRead: 0.01, cacheWrite: 0.125 },
};

export type UsageRow = { model: string; inputTokens: number; outputTokens: number; cacheRead: number; cacheWrite: number };

export function estimateCost(rows: UsageRow[]): number {
  let usd = 0;
  for (const r of rows) {
    const p = PRICES[r.model] ?? PRICES["claude-sonnet-5-5"];
    usd += (r.inputTokens * p.in + r.outputTokens * p.out + r.cacheRead * p.cacheRead + r.cacheWrite * p.cacheWrite) / 1_000_000;
  }
  return usd;
}

export const totalTokens = (rows: UsageRow[]) =>
  rows.reduce((s, r) => s + r.inputTokens + r.outputTokens + r.cacheRead + r.cacheWrite, 0);

/** Anahtarı ücretsiz bir uçla dener (model listesi). */
export async function testKey(key: string): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    const client = new Anthropic({ apiKey: key, maxRetries: 0, timeout: 15_000 });
    await client.models.list({ limit: 1 });
    return { ok: true };
  } catch (e) {
    if (e instanceof Anthropic.AuthenticationError) return { ok: false, error: "Anahtar geçersiz" };
    if (e instanceof Anthropic.PermissionDeniedError) return { ok: false, error: "Anahtarın yetkisi yok" };
    if (e instanceof Anthropic.APIError) return { ok: false, error: `API hatası ${e.status ?? ""}`.trim() };
    return { ok: false, error: "Bağlantı kurulamadı" };
  }
}
