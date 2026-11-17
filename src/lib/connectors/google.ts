import { db } from "@/lib/db";
import type { Connector, ExternalConversation, ExternalMessage } from "./types";
import { googleEnv, redirectUri } from "./config";

const starMap: Record<string, number> = { ONE: 1, TWO: 2, THREE: 3, FOUR: 4, FIVE: 5 };
export const GOOGLE_SCOPE = "https://www.googleapis.com/auth/business.manage";

export function googleAuthUrl(state: string): string | null {
  const { clientId } = googleEnv();
  if (!clientId) return null;
  const q = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri("google"),
    response_type: "code",
    scope: GOOGLE_SCOPE,
    access_type: "offline",
    prompt: "consent",
    state,
  });
  return `https://accounts.google.com/o/oauth2/v2/auth?${q}`;
}

type TokenRes = { access_token?: string; refresh_token?: string; expires_in?: number };

async function tokenRequest(body: Record<string, string>): Promise<TokenRes | null> {
  const { clientId, clientSecret } = googleEnv();
  if (!clientId || !clientSecret) return null;
  const r = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    body: new URLSearchParams({ client_id: clientId, client_secret: clientSecret, ...body }),
  });
  return r.ok ? ((await r.json()) as TokenRes) : null;
}

/** OAuth code -> token; ilk hesap/konumu bulur. */
export async function exchangeGoogleCode(
  code: string,
): Promise<
  | { ok: true; accessToken: string; refreshToken?: string; expiresAt: Date; location?: string; locationTitle?: string }
  | { ok: false; error: string }
> {
  try {
    const t = await tokenRequest({ grant_type: "authorization_code", code, redirect_uri: redirectUri("google") });
    if (!t?.access_token) return { ok: false, error: "Google token alınamadı" };
    const expiresAt = new Date(Date.now() + (t.expires_in ?? 3600) * 1000);
    const auth = { authorization: `Bearer ${t.access_token}` };
    let location: string | undefined;
    let locationTitle: string | undefined;
    const acc = await fetch("https://mybusinessaccountmanagement.googleapis.com/v1/accounts", { headers: auth });
    if (acc.ok) {
      const account = ((await acc.json()) as { accounts?: { name: string }[] }).accounts?.[0]?.name;
      if (account) {
        const loc = await fetch(
          `https://mybusinessbusinessinformation.googleapis.com/v1/${account}/locations?readMask=name,title&pageSize=1`,
          { headers: auth },
        );
        if (loc.ok) {
          const l = ((await loc.json()) as { locations?: { name: string; title?: string }[] }).locations?.[0];
          if (l) {
            location = `${account}/${l.name}`; // accounts/X/locations/Y
            locationTitle = l.title;
          }
        }
      }
    }
    return { ok: true, accessToken: t.access_token, refreshToken: t.refresh_token, expiresAt, location, locationTitle };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Google bağlantı hatası" };
  }
}

/** Gecerli erisim tokeni verir; suresi dolduysa yenileyip kanala yazar. Anahtar yoksa null (mock mod). */
async function accessTokenFor(channelId: string): Promise<{ token: string; location: string } | null> {
  const ch = await db.channel.findUnique({ where: { id: channelId } });
  const location = ch?.externalId;
  if (!ch || !location) return null;
  if (ch.accessToken && ch.tokenExpiresAt && ch.tokenExpiresAt.getTime() > Date.now() + 60_000)
    return { token: ch.accessToken, location };
  if (ch.refreshToken) {
    const t = await tokenRequest({ grant_type: "refresh_token", refresh_token: ch.refreshToken });
    if (t?.access_token) {
      await db.channel.update({
        where: { id: ch.id },
        data: { accessToken: t.access_token, tokenExpiresAt: new Date(Date.now() + (t.expires_in ?? 3600) * 1000) },
      });
      return { token: t.access_token, location };
    }
  }
  const dev = process.env.GOOGLE_BUSINESS_TOKEN;
  return dev ? { token: dev, location } : null;
}

type GReview = {
  reviewId: string;
  reviewer?: { displayName?: string };
  starRating?: string;
  comment?: string;
  createTime?: string;
  reviewReply?: { comment?: string; updateTime?: string };
};

/** Yorumlari listeler. Gercek baglanti yoksa null. */
export async function fetchReviews(channelId: string): Promise<GReview[] | null> {
  const a = await accessTokenFor(channelId);
  if (!a) return null;
  const r = await fetch(`https://mybusiness.googleapis.com/v4/${a.location}/reviews?pageSize=50&orderBy=updateTime%20desc`, {
    headers: { authorization: `Bearer ${a.token}` },
  });
  if (!r.ok) throw new Error(`Google yorumları ${r.status}`);
  return ((await r.json()) as { reviews?: GReview[] }).reviews ?? [];
}

function toExternal(r: GReview): ExternalMessage {
  const rating = starMap[r.starRating ?? ""];
  return {
    externalConversationId: r.reviewId,
    contactName: r.reviewer?.displayName ?? "Google kullanıcısı",
    subject: rating ? `${rating} yıldızlı yorum` : "Google yorumu",
    body: r.comment ?? "(yorum metni yok)",
    rating,
    at: r.createTime ? new Date(r.createTime) : undefined,
  };
}

export const googleConnector: Connector = {
  type: "GOOGLE",
  async listConversations(channel): Promise<ExternalConversation[]> {
    const reviews = await fetchReviews(channel.id).catch(() => null);
    if (!reviews) return []; // anahtar yok: mock mod
    return reviews.map((r) => {
      const m = toExternal(r);
      const messages: ExternalConversation["messages"] = [
        { body: m.body, inbound: true, rating: m.rating, at: m.at ?? new Date() },
      ];
      if (r.reviewReply?.comment)
        messages.push({ body: r.reviewReply.comment, inbound: false, at: new Date(r.reviewReply.updateTime ?? Date.now()) });
      return { externalId: r.reviewId, contactName: m.contactName, subject: m.subject, messages };
    });
  },
  async sendMessage(channel, conv, body) {
    const a = conv.externalId ? await accessTokenFor(channel.id) : null;
    if (!a || !conv.externalId) return { ok: true, externalId: `g-sim-${Date.now()}` }; // mock mod
    try {
      const r = await fetch(`https://mybusiness.googleapis.com/v4/${a.location}/reviews/${conv.externalId}/reply`, {
        method: "PUT",
        headers: { "content-type": "application/json", authorization: `Bearer ${a.token}` },
        body: JSON.stringify({ comment: body }),
      });
      if (!r.ok) return { ok: false, error: `Google yanıt ${r.status}` };
      return { ok: true, externalId: `g-reply-${conv.externalId}` };
    } catch (e) {
      return { ok: false, error: String(e) };
    }
  },
  parseWebhook(payload) {
    const p = payload as { reviews?: GReview[] } | null;
    return (p?.reviews ?? []).map(toExternal);
  },
};
