import { createHmac, timingSafeEqual } from "node:crypto";

const secret = () => process.env.AUTH_SECRET ?? "dev-only-secret";
const sign = (v: string) => createHmac("sha256", secret()).update(v).digest("base64url");

/** OAuth state: isletme kimligi + zaman damgasi, imzali (CSRF korumasi). */
export function makeState(businessId: string): string {
  const v = `${businessId}.${Date.now()}`;
  return `${v}.${sign(v)}`;
}

export function readState(state: string | null, maxAgeMs = 15 * 60_000): string | null {
  if (!state) return null;
  const i = state.lastIndexOf(".");
  if (i < 0) return null;
  const v = state.slice(0, i);
  const a = Buffer.from(state.slice(i + 1));
  const b = Buffer.from(sign(v));
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  const [businessId, ts] = v.split(".");
  if (!businessId || Date.now() - Number(ts) > maxAgeMs) return null;
  return businessId;
}
