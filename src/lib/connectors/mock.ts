import type { Connector, ExternalMessage } from "./types";

const people = ["Ayse Y.", "Mehmet K.", "Zeynep A.", "Can D.", "Elif S.", "Burak T."];
const reviews: { body: string; rating: number }[] = [
  { body: "Cok guzel bir yer, personel ilgiliydi. Tesekkurler!", rating: 5 },
  { body: "Urun taze ve lezzetliydi, tekrar gelirim.", rating: 5 },
  { body: "Siparisim 40 dakika gec geldi, bekledim.", rating: 2 },
  { body: "Fiyatlar biraz yuksek ama kalite iyi.", rating: 4 },
  { body: "Hizmet berbatti, kimse ilgilenmedi.", rating: 1 },
];
const dms = [
  "Merhaba, bugun saat kaca kadar aciksiniz?",
  "Pazar gunu rezervasyon yapabilir miyiz?",
  "Fiyat listesini atabilir misiniz?",
  "Kargo yapiyor musunuz?",
];

function pick<T>(a: T[]): T {
  return a[Math.floor(Math.random() * a.length)];
}

export function fakeMessage(kind: "GOOGLE" | "INSTAGRAM" | "MOCK" = "MOCK"): ExternalMessage {
  const name = pick(people);
  const k = kind === "MOCK" ? pick<"GOOGLE" | "INSTAGRAM">(["GOOGLE", "INSTAGRAM"]) : kind;
  if (k === "GOOGLE") {
    const r = pick(reviews);
    return {
      externalConversationId: `mock-g-${name}`,
      contactName: name,
      subject: `${r.rating} yildizli yorum`,
      body: r.body,
      rating: r.rating,
    };
  }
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
