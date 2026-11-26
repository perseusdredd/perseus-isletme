import { createHmac, timingSafeEqual } from "node:crypto";
import { db } from "@/lib/db";
import type { Connector, ExternalMessage } from "./types";
import { instagramEnv, redirectUri } from "./config";

const GRAPH = "https://graph.facebook.com/v21.0";
export const IG_WINDOW_MS = 24 * 60 * 60 * 1000;

/**
 * Meta yetkilendirme adresi: Instagram API (Unified login = Facebook Login for Business).
 * Kapsamlar INSTAGRAM_CONFIG_ID yapılandırmasında tanımlı; config_id verilince scope gönderilmez.
 */
export function instagramAuthUrl(state: string): string | null {
  const { appId, configId } = instagramEnv();
  if (!appId || !configId) return null;
  const q = new URLSearchParams({
    client_id: appId,
    config_id: configId,
    redirect_uri: redirectUri("instagram"),
    response_type: "code",
    override_default_response_type: "true",
    state,
  });
  return `https://www.facebook.com/dialog/oauth?${q}`;
}

type IgAccount = { userId: string; username?: string };

/** Token'a atanmış Instagram hesabını bulur (sistem kullanıcısı token'ı: assigned_instagram_accounts). */
async function findInstagramAccount(token: string): Promise<IgAccount | null> {
  try {
    const r = await fetch(`${GRAPH}/me/assigned_instagram_accounts?${new URLSearchParams({ fields: "id,username", access_token: token })}`);
    if (!r.ok) {
      console.error("[instagram] hesap listesi", r.status, (await r.text()).slice(0, 200));
      return null;
    }
    const j = (await r.json()) as { data?: { id?: string; username?: string }[] };
    const ig = j.data?.[0];
    if (!ig?.id) {
      console.error("[instagram] token'a atanmış Instagram hesabı yok");
      return null;
    }
    return { userId: String(ig.id), username: ig.username };
  } catch (e) {
    console.error("[instagram] hesap tespiti", e);
    return null;
  }
}

/** Mesajı atan kişinin görünen adı: "Ad (@kullanici)" ya da "@kullanici". Bulunamazsa null. */
export async function fetchInstagramContactName(token: string | null | undefined, igsid: string): Promise<string | null> {
  if (!token) return null;
  try {
    const r = await fetch(`${GRAPH}/${igsid}?${new URLSearchParams({ fields: "name,username", access_token: token })}`);
    if (!r.ok) return null;
    const j = (await r.json()) as { name?: string; username?: string };
    if (j.name && j.username) return `${j.name} (@${j.username})`;
    if (j.username) return `@${j.username}`;
    return j.name ?? null;
  } catch {
    return null;
  }
}

/** Hesabı uygulamanın mesaj webhook'una abone eder (DM'lerin gelmesi için gerekli). */
async function subscribeInstagramWebhooks(igId: string, token: string): Promise<void> {
  try {
    const r = await fetch(`${GRAPH}/${igId}/subscribed_apps`, {
      method: "POST",
      body: new URLSearchParams({ subscribed_fields: "messages", access_token: token }),
    });
    if (!r.ok) console.error("[instagram] webhook aboneliği", r.status, (await r.text()).slice(0, 200));
  } catch (e) {
    console.error("[instagram] webhook aboneliği", e);
  }
}

/** code -> sistem kullanıcısı token'ı (süresiz) + yetki verilen Instagram hesabı. */
export async function exchangeInstagramCode(
  code: string,
): Promise<{ ok: true; token: string; userId: string; expiresAt: Date | null; username?: string } | { ok: false; error: string }> {
  const { appId, appSecret } = instagramEnv();
  if (!appId || !appSecret) return { ok: false, error: "Instagram uygulama anahtarları yok" };
  try {
    const r = await fetch(
      `${GRAPH}/oauth/access_token?${new URLSearchParams({
        client_id: appId,
        client_secret: appSecret,
        redirect_uri: redirectUri("instagram"),
        code,
      })}`,
    );
    if (!r.ok) {
      console.error("[instagram] token değişimi", r.status, (await r.text()).slice(0, 300));
      return { ok: false, error: `Instagram token ${r.status}` };
    }
    const t = (await r.json()) as { access_token?: string; expires_in?: number };
    if (!t.access_token) return { ok: false, error: "Token alınamadı" };
    const token = t.access_token;
    const found = await findInstagramAccount(token);
    if (!found) return { ok: false, error: "Instagram hesabı bulunamadı" };
    const { userId, username } = found;
    await subscribeInstagramWebhooks(userId, token);
    // Sistem kullanıcısı token'ı süresizdir; expires_in gelirse saklanır.
    const expiresAt = t.expires_in ? new Date(Date.now() + t.expires_in * 1000) : null;
    return { ok: true, token, userId, expiresAt, username };
  } catch (e) {
    console.error("[instagram] bağlantı hatası", e);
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
      const r = await fetch(`${GRAPH}/${channel.externalId ?? "me"}/messages`, {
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
