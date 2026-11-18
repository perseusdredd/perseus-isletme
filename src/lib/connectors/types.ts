export type ChannelKind = "MOCK" | "INSTAGRAM" | "GOOGLE" | "WHATSAPP";

export type ExternalMessage = {
  externalConversationId: string;
  contactName: string;
  subject?: string;
  body: string;
  rating?: number;
  at?: Date;
};

export type ExternalConversation = {
  externalId: string;
  contactName: string;
  subject?: string;
  messages: { body: string; inbound: boolean; rating?: number; at: Date }[];
};

export type ChannelRef = { id: string; type: ChannelKind; externalId: string | null };

export interface Connector {
  type: ChannelKind;
  /** Kanaldan konusmalari ceker (gercek API yoksa bos doner). */
  listConversations(channel: ChannelRef): Promise<ExternalConversation[]>;
  /** Giden mesaji kanala yollar. */
  sendMessage(
    channel: ChannelRef,
    conv: { id?: string; externalId: string | null },
    body: string,
  ): Promise<{ ok: boolean; externalId?: string; error?: string }>;
  /** Webhook govdesini ortak mesaj formatina cevirir. */
  parseWebhook(payload: unknown): ExternalMessage[];
}
