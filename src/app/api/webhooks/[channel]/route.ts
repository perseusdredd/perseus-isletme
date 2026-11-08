import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getConnector, type ChannelKind } from "@/lib/connectors";
import { ingestMessage } from "@/lib/connectors/service";
import { verifyMetaSignature, verifyWebhookChallenge } from "@/lib/connectors/instagram";
import { instagramEnv } from "@/lib/connectors/config";

const kinds: Record<string, ChannelKind> = { mock: "MOCK", instagram: "INSTAGRAM", google: "GOOGLE" };

// Meta webhook dogrulama el sikismasi: GET ?hub.mode=subscribe&hub.verify_token=...&hub.challenge=...
export async function GET(req: Request, { params }: { params: Promise<{ channel: string }> }) {
  const { channel } = await params;
  if (channel === "instagram") {
    const challenge = verifyWebhookChallenge(new URL(req.url).searchParams);
    if (challenge !== null) return new Response(challenge, { status: 200 });
  }
  return NextResponse.json({ error: "Gecersiz" }, { status: 403 });
}

/**
 * POST /api/webhooks/{mock|instagram|google}
 * Instagram: X-Hub-Signature-256 (INSTAGRAM_APP_SECRET) dogrulanir, kanal entry.id ile bulunur.
 * Diger: x-webhook-secret = WEBHOOK_SECRET ve ?channelId=...
 */
export async function POST(req: Request, { params }: { params: Promise<{ channel: string }> }) {
  const { channel } = await params;
  const kind = kinds[channel];
  if (!kind) return NextResponse.json({ error: "Bilinmeyen kanal" }, { status: 404 });
  const raw = await req.text();
  let payload: unknown = null;
  try {
    payload = JSON.parse(raw);
  } catch {
    /* bos govde */
  }

  if (kind === "INSTAGRAM" && instagramEnv().appSecret) {
    if (!verifyMetaSignature(raw, req.headers.get("x-hub-signature-256")))
      return NextResponse.json({ error: "Imza gecersiz" }, { status: 401 });
  } else {
    const secret = process.env.WEBHOOK_SECRET;
    if (secret && req.headers.get("x-webhook-secret") !== secret)
      return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });
    if (!secret && process.env.NODE_ENV === "production")
      return NextResponse.json({ error: "WEBHOOK_SECRET tanimli degil" }, { status: 503 });
  }

  const connector = getConnector(kind);
  let total = 0;

  if (kind === "INSTAGRAM" && instagramEnv().appSecret) {
    // Meta bir istekte birden cok hesabin (entry.id) olaylarini gonderebilir.
    const entries = (payload as { entry?: { id?: string }[] } | null)?.entry ?? [];
    for (const e of entries) {
      const ch = e.id ? await db.channel.findFirst({ where: { type: "INSTAGRAM", externalId: String(e.id) } }) : null;
      if (!ch) continue;
      const msgs = connector.parseWebhook({ entry: [e] });
      for (const m of msgs) await ingestMessage(ch.businessId, ch.id, m);
      total += msgs.length;
    }
    return NextResponse.json({ ok: true, count: total }); // Meta 200 bekler
  }

  const channelId = new URL(req.url).searchParams.get("channelId");
  const ch = channelId ? await db.channel.findFirst({ where: { id: channelId, type: kind } }) : null;
  if (!ch) return NextResponse.json({ error: "channelId gerekli" }, { status: 400 });
  const msgs = connector.parseWebhook(payload);
  for (const m of msgs) await ingestMessage(ch.businessId, ch.id, m);
  return NextResponse.json({ ok: true, count: msgs.length });
}
