import type { Connector, ExternalMessage } from "./types";

const people = ["Ayşe Y.", "Mehmet K.", "Zeynep A.", "Can D.", "Elif S.", "Burak T."];
const reviews: { body: string; rating: number }[] = [
  { body: "Çok güzel bir yer, personel ilgiliydi. Teşekkürler!", rating: 5 },
  { body: "Ürün taze ve lezzetliydi, tekrar gelirim.", rating: 5 },
  { body: "Siparişim 40 dakika geç geldi, bekledim.", rating: 2 },
  { body: "Fiyatlar biraz yüksek ama kalite iyi.", rating: 4 },
  { body: "Hizmet berbattı, kimse ilgilenmedi.", rating: 1 },
];
const dms = [
  "Merhaba, bugün saat kaça kadar açıksınız?",
  "Pazar günü rezervasyon yapabilir miyiz?",
  "Fiyat listesini atabilir misiniz?",
  "Kargo yapıyor musunuz?",
];

function pick<T>(a: T[]): T {
  return a[Math.floor(Math.random() * a.length)];
}

export function fakeMessage(kind: "GOOGLE" | "INSTAGRAM" | "WHATSAPP" | "MOCK" = "MOCK"): ExternalMessage {
  const name = pick(people);
  const k = kind === "MOCK" ? pick<"GOOGLE" | "INSTAGRAM">(["GOOGLE", "INSTAGRAM"]) : kind;
  if (k === "GOOGLE") {
    const r = pick(reviews);
    return {
      externalConversationId: `mock-g-${name}`,
      contactName: name,
      subject: `${r.rating} yıldızlı yorum`,
      body: r.body,
      rating: r.rating,
    };
  }
  if (k === "WHATSAPP")
    return { externalConversationId: `mock-wa-${name}`, contactName: name, subject: "WhatsApp", body: pick(dms) };
  return { externalConversationId: `mock-ig-${name}`, contactName: name, subject: "Instagram DM", body: pick(dms) };
}

export const mockConnector: Connector = {
  type: "MOCK",
  async listConversations() {
    return [];
  },
  async sendMessage() {
    return { ok: true, externalId: `mock-out-${Date.now()}` };
  },
  parseWebhook(payload) {
    const p = payload as { messages?: ExternalMessage[] } | null;
    return p?.messages?.filter((m) => m?.externalConversationId && m?.body) ?? [];
  },
};
