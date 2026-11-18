import { createHmac, timingSafeEqual } from "node:crypto";
import { db } from "@/lib/db";
import type { Connector, ExternalMessage } from "./types";
import { whatsappEnv } from "./config";

const GRAPH = "https://graph.facebook.com/v21.0";
/** WhatsApp "musteri hizmetleri penceresi": serbest metin yaniti son gelen mesajdan 24 saat icinde. */
export const WA_WINDOW_MS = 24 * 60 * 60 * 1000;

export function withinWhatsappWindow(lastInboundAt: Date | null | undefined, now = new Date()): boolean {
  if (!lastInboundAt) return false;
  return now.getTime() - lastInboundAt.getTime() <= WA_WINDOW_MS;
}

/** X-Hub-Signature-256 dogrulamasi (WHATSAPP_APP_SECRET). Sir yoksa dogrulanamaz -> false. */
export function verifyWhatsappSignature(rawBody: string, header: string | null): boolean {
  const { appSecret } = whatsappEnv();
  if (!appSecret || !header?.startsWith("sha256=")) return false;
  const expected = createHmac("sha256", appSecret).update(rawBody).digest("hex");
  const a = Buffer.from(header.slice(7));
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

export function verifyWhatsappChallenge(params: URLSearchParams): string | null {
  const { verifyToken } = whatsappEnv();
  if (params.get("hub.mode") === "subscribe" && verifyToken && params.get("hub.verify_token") === verifyToken)
    return params.get("hub.challenge") ?? "";
  return null;
}

type WaPayload = {
  entry?: {
    changes?: {
      value?: {
        metadata?: { phone_number_id?: string };
        contacts?: { wa_id?: string; profile?: { name?: string } }[];
        messages?: { from?: string; timestamp?: string; type?: string; text?: { body?: string } }[];
      };
    }[];
  }[];
};

/** Webhook govdesindeki is numarasi kimlikleri (kanal eslemesi icin). */
export function phoneNumberIds(payload: unknown): string[] {
  const ids = new Set<string>();
  for (const e of (payload as WaPayload | null)?.entry ?? [])
    for (const c of e.changes ?? []) if (c.value?.metadata?.phone_number_id) ids.add(c.value.metadata.phone_number_id);
  return [...ids];
}

/** Yalnizca bir is numarasina (phoneNumberId) ait metin mesajlarini ayiklar. */
export function parseWhatsapp(payload: unknown, phoneNumberId?: string): ExternalMessage[] {
  const out: ExternalMessage[] = [];
  for (const e of (payload as WaPayload | null)?.entry ?? [])
    for (const c of e.changes ?? []) {
      const v = c.value;
      if (!v) continue;
      if (phoneNumberId && v.metadata?.phone_number_id !== phoneNumberId) continue;
      for (const m of v.messages ?? []) {
        if (!m.from || m.type !== "text" || !m.text?.body) continue;
        const name = v.contacts?.find((x) => x.wa_id === m.from)?.profile?.name;
        out.push({
          externalConversationId: m.from,
          contactName: name || `WhatsApp ${m.from.slice(-4)}`,
          subject: "WhatsApp",
          body: m.text.body,
          at: m.timestamp ? new Date(Number(m.timestamp) * 1000) : undefined,
        });
      }
    }
  return out;
}

export const whatsappConnector: Connector = {
  type: "WHATSAPP",
  async listConversations() {
    return []; // mesajlar webhook ile gelir
  },
  async sendMessage(channel, conv, body) {
    if (conv.id) {
      const last = await db.message.findFirst({
        where: { conversationId: conv.id, direction: "INBOUND" },
        orderBy: { createdAt: "desc" },
        select: { createdAt: true },
      });
      if (!withinWhatsappWindow(last?.createdAt))
        return { ok: false, error: "WhatsApp 24 saatlik yanıt penceresi kapandı; yanıt gönderilemez." };
    }
    const row = await db.channel.findUnique({ where: { id: channel.id } });
    const env = whatsappEnv();
    const token = row?.accessToken ?? env.devToken;
    const phoneId = row?.externalId ?? env.devPhoneId;
    if (!token || !phoneId || !conv.externalId) return { ok: true, externalId: `wa-sim-${Date.now()}` }; // mock mod
    try {
      const r = await fetch(`${GRAPH}/${phoneId}/messages`, {
        method: "POST",
        headers: { "content-type": "application/json", authorization: `Bearer ${token}` },
        body: JSON.stringify({
          messaging_product: "whatsapp",
          to: conv.externalId,
          type: "text",
          text: { body },
        }),
      });
      if (!r.ok) return { ok: false, error: `WhatsApp ${r.status}` };
      const j = (await r.json()) as { messages?: { id?: string }[] };
      return { ok: true, externalId: j.messages?.[0]?.id };
    } catch (e) {
      return { ok: false, error: String(e) };
    }
  },
  parseWebhook(payload) {
    return parseWhatsapp(payload);
  },
};
