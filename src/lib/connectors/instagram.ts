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

/** Token'a yetki verilen Instagram hesabını bulur; Meta'nın farklı yanıt biçimleri için sırayla dener. */
async function findInstagramAccount(token: string, appId: string, appSecret: string): Promise<IgAccount | null> {
  const get = async (path: string, params: Record<string, string> = {}) => {
    const r = await fetch(`${GRAPH}/${path}?${new URLSearchParams({ ...params, access_token: token })}`);
    const text = await r.text();
    console.error(`[instagram] ${path.replace(/\d{6,}/g, "#")} ${r.status}`, text.slice(0, 300));
    try {
      return r.ok ? (JSON.parse(text) as Record<string, unknown>) : null;
    } catch {
      return null;
    }
  };
  type Row = { id?: string; username?: string; instagram_business_account?: { id?: string; username?: string } };
  const pick = (rows: unknown): IgAccount | null => {
    const r = (rows as { data?: Row[] } | null)?.data?.[0];
    const ig = r?.instagram_business_account ?? r;
    return ig?.id ? { userId: String(ig.id), username: ig.username } : null;
  };

  // 1) debug_token granular_scopes -> target_ids
  const d = await fetch(`${GRAPH}/debug_token?${new URLSearchParams({ input_token: token, access_token: `${appId}|${appSecret}` })}`);
  if (d.ok) {
    const dj = (await d.json()) as { data?: { granular_scopes?: { scope: string; target_ids?: string[] }[] } };
    console.error("[instagram] debug_token", JSON.stringify(dj.data ?? {}).slice(0, 600));
    const sc = dj.data?.granular_scopes ?? [];
    const id = (sc.find((x) => x.scope === "instagram_manage_messages") ?? sc.find((x) => x.scope === "instagram_basic"))?.target_ids?.[0];
    if (id) {
      const me = await get(id, { fields: "username" });
      return { userId: id, username: (me as { username?: string } | null)?.username };
    }
  }
  // 2) Sayfa uzerinden bagli Instagram hesabi
  const viaPages = pick(await get("me/accounts", { fields: "instagram_business_account{id,username}" }));
  if (viaPages) return viaPages;
  // 2b) Diger olasi uclar (teshis icin yanitlar gunluge yazilir)
  for (const [path, params] of [
    ["me", { fields: "id,name" }],
    ["me/permissions", {}],
    ["me/assigned_instagram_accounts", { fields: "id,username" }],
    ["me/instagram_accounts", { fields: "id,username" }],
    ["me/granular_scopes", {}],
  ] as [string, Record<string, string>][]) {
    const r = pick(await get(path, params));
    if (r) return r;
  }
  // 3) Is portfoyu uzerinden
  const biz = (await get("me/businesses", { fields: "id" })) as { data?: { id: string }[] } | null;
  for (const b of biz?.data ?? []) {
    for (const edge of ["instagram_accounts", "owned_instagram_accounts"]) {
      const r = pick(await get(`${b.id}/${edge}`, { fields: "id,username" }));
      if (r) return r;
    }
  }
  console.error("[instagram] hesap bulunamadı");
  return null;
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
    const found = await findInstagramAccount(token, appId, appSecret);
    if (!found) return { ok: false, error: "Instagram hesabı bulunamadı" };
    const { userId, username } = found;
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
