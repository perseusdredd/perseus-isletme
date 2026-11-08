import type { Connector, ExternalMessage } from "./types";

const token = () => process.env.INSTAGRAM_ACCESS_TOKEN;

export const instagramConnector: Connector = {
  type: "INSTAGRAM",
  async listConversations() {
    // Gercek Graph API cagrisi token gelince eklenecek.
    return [];
  },
  async sendMessage(_channel, conv, body) {
    if (!token() || !conv.externalId) return { ok: true, externalId: `ig-sim-${Date.now()}` };
    try {
      const r = await fetch("https://graph.facebook.com/v21.0/me/messages", {
        method: "POST",
        headers: { "content-type": "application/json", authorization: `Bearer ${token()}` },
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
      entry?: { messaging?: { sender?: { id: string }; timestamp?: number; message?: { text?: string } }[] }[];
    } | null;
    for (const e of p?.entry ?? [])
      for (const m of e.messaging ?? [])
        if (m.sender?.id && m.message?.text)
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
