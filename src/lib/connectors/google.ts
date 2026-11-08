import type { Connector, ExternalMessage } from "./types";

const starMap: Record<string, number> = { ONE: 1, TWO: 2, THREE: 3, FOUR: 4, FIVE: 5 };

export const googleConnector: Connector = {
  type: "GOOGLE",
  async listConversations() {
    // Google Business Profile API anahtari gelince eklenecek.
    return [];
  },
  async sendMessage() {
    if (!process.env.GOOGLE_BUSINESS_TOKEN) return { ok: true, externalId: `g-sim-${Date.now()}` };
    return { ok: false, error: "Google yanit gonderimi henuz bagli degil" };
  },
  parseWebhook(payload) {
    const p = payload as {
      reviews?: { reviewId: string; reviewer?: { displayName?: string }; starRating?: string; comment?: string; createTime?: string }[];
    } | null;
    const out: ExternalMessage[] = [];
    for (const r of p?.reviews ?? []) {
      const rating = starMap[r.starRating ?? ""];
      out.push({
        externalConversationId: r.reviewId,
        contactName: r.reviewer?.displayName ?? "Google kullanicisi",
        subject: rating ? `${rating} yildizli yorum` : "Google yorumu",
        body: r.comment ?? "(yorum metni yok)",
        rating,
        at: r.createTime ? new Date(r.createTime) : undefined,
      });
    }
    return out;
  },
};
