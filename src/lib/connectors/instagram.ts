import { createHmac, timingSafeEqual } from "node:crypto";
import { db } from "@/lib/db";
import type { Connector, ExternalMessage } from "./types";
import { instagramEnv, redirectUri } from "./config";

const GRAPH = "https://graph.instagram.com/v21.0";
export const IG_WINDOW_MS = 24 * 60 * 60 * 1000;
export const IG_SCOPES = ["instagram_business_basic", "instagram_business_manage_messages"];

/** Meta OAuth yetkilendirme adresi (Instagram Login). */
export function instagramAuthUrl(state: string): string | null {
  const { appId } = instagramEnv();
  if (!appId) return null;
  const q = new URLSearchParams({
    client_id: appId,
    redirect_uri: redirectUri("instagram"),
    response_type: "code",
    scope: IG_SCOPES.join(","),
    state,
  });
  return `https://www.instagram.com/oauth/authorize?${q}`;
}

/** code -> kisa omurlu token -> uzun omurlu (60 gun) token. */
export async function exchangeInstagramCode(
  code: string,
): Promise<{ ok: true; token: string; userId: string; expiresAt: Date; username?: string } | { ok: false; error: string }> {
  const { appId, appSecret } = instagramEnv();
  if (!appId || !appSecret) return { ok: false, error: "Instagram uygulama anahtarları yok" };
  try {
    const r = await fetch("https://api.instagram.com/oauth/access_token", {
      method: "POST",
      body: new URLSearchParams({
        client_id: appId,
        client_secret: appSecret,
        grant_type: "authorization_code",
        redirect_uri: redirectUri("instagram"),
        code,
      }),
    });
    if (!r.ok) return { ok: false, error: `Instagram token ${r.status}` };
    const short = (await r.json()) as { access_token?: string; user_id?: string | number };
    if (!short.access_token) return { ok: false, error: "Token alınamadı" };
    const l = await fetch(
      `https://graph.instagram.com/access_token?${new URLSearchParams({
        grant_type: "ig_exchange_token",
        client_secret: appSecret,
        access_token: short.access_token,
      })}`,
    );
    const long = l.ok ? ((await l.json()) as { access_token?: string; expires_in?: number }) : {};
    const token = long.access_token ?? short.access_token;
    const expiresAt = new Date(Date.now() + (long.expires_in ?? 3600) * 1000);
    let userId = String(short.user_id ?? "");
    let username: string | undefined;
    const me = await fetch(`${GRAPH}/me?fields=user_id,username`, { headers: { authorization: `Bearer ${token}` } });
    if (me.ok) {
      const j = (await me.json()) as { user_id?: string; username?: string; id?: string };
      userId = String(j.user_id ?? j.id ?? userId);
      username = j.username;
    }
    return { ok: true, token, userId, expiresAt, username };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Instagram bağlantı hatası" };
  }
}

/** Meta webhook imzasi (X-Hub-Signature-256) dogrulamasi. Uygulama sirri yoksa dogrulanamaz -> false. */
export function verifyMetaSignature(rawBody: string, header: string | null): boolean {
  const { appSecret } = instagramEnv();
  if (!appSecret || !header?.startsWith("sha256=")) return false;
  const expected = createHmac("sha256", appSecret).update(rawBody).digest("hex");
  const a = Buffer.from(header.slice(7));
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

/** GET hub.challenge el sikismasi. Basarisizsa null. */
export function verifyWebhookChallenge(params: URLSearchParams): string | null {
  const { verifyToken } = instagramEnv();
  if (params.get("hub.mode") === "subscribe" && verifyToken && params.get("hub.verify_token") === verifyToken)
    return params.get("hub.challenge") ?? "";
  return null;
}

/** 24 saat kurali: son gelen mesajdan bu yana 24 saat gectiyse yanit gonderilemez. */
export function withinReplyWindow(lastInboundAt: Date | null | undefined, now = new Date()): boolean {
  if (!lastInboundAt) return false;
  return now.getTime() - lastInboundAt.getTime() <= IG_WINDOW_MS;
}

export const instagramConnector: Connector = {
  type: "INSTAGRAM",
  async listConversations() {
    // Instagram DM'leri webhook ile gelir; gecmis cekme gerekmiyor.
    return [];
  },
  async sendMessage(channel, conv, body) {
    if (conv.id) {
      const last = await db.message.findFirst({
        where: { conversationId: conv.id, direction: "INBOUND" },
        orderBy: { createdAt: "desc" },
        select: { createdAt: true },
      });
      if (!withinReplyWindow(last?.createdAt))
        return { ok: false, error: "Instagram 24 saatlik yanıt penceresi kapandı; yanıt gönderilemez." };
    }
    const row = await db.channel.findUnique({ where: { id: channel.id } });
    const token = row?.accessToken ?? instagramEnv().devToken;
    if (!token || !conv.externalId) return { ok: true, externalId: `ig-sim-${Date.now()}` }; // mock mod
    try {
      const r = await fetch(`${GRAPH}/me/messages`, {
        method: "POST",
        headers: { "content-type": "application/json", authorization: `Bearer ${token}` },
        body: JSON.stringify({ recipient: { id: conv.externalId }, message: { text: body } }),
      });
      if (!r.ok) return { ok: false, error: `Instagram ${r.status}` };
      const j = (await r.json()) as { message_id?: string };
      return { ok: true, externalId: j.message_id };
    } catch (e) {
      return { ok: false, error: String(e) };
    }
  },
  parseWebhook(payload) {
    const out: ExternalMessage[] = [];
    const p = payload as {
      entry?: {
        messaging?: { sender?: { id: string }; timestamp?: number; message?: { text?: string; is_echo?: boolean } }[];
      }[];
    } | null;
    for (const e of p?.entry ?? [])
      for (const m of e.messaging ?? [])
        if (m.sender?.id && m.message?.text && !m.message.is_echo)
          out.push({
            externalConversationId: m.sender.id,
            contactName: `Instagram ${m.sender.id.slice(-4)}`,
            subject: "Instagram DM",
            body: m.message.text,
            at: m.timestamp ? new Date(m.timestamp) : undefined,
          });
    return out;
  },
};
