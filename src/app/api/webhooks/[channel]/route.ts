import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getConnector, type ChannelKind } from "@/lib/connectors";
import { ingestMessage } from "@/lib/connectors/service";

const kinds: Record<string, ChannelKind> = { mock: "MOCK", instagram: "INSTAGRAM", google: "GOOGLE" };

// Instagram/Meta dogrulama el sikismasi
export async function GET(req: Request, { params }: { params: Promise<{ channel: string }> }) {
  const { channel } = await params;
  const u = new URL(req.url);
  if (
    channel === "instagram" &&
    u.searchParams.get("hub.mode") === "subscribe" &&
    process.env.WEBHOOK_SECRET &&
    u.searchParams.get("hub.verify_token") === process.env.WEBHOOK_SECRET
  )
    return new Response(u.searchParams.get("hub.challenge") ?? "", { status: 200 });
  return NextResponse.json({ error: "Gecersiz" }, { status: 403 });
}

/**
 * POST /api/webhooks/{mock|instagram|google}?channelId=...
 * Header: x-webhook-secret = WEBHOOK_SECRET (tanimliysa zorunlu, uretimde zorunlu)
 */
export async function POST(req: Request, { params }: { params: Promise<{ channel: string }> }) {
  const { channel } = await params;
  const kind = kinds[channel];
  if (!kind) return NextResponse.json({ error: "Bilinmeyen kanal" }, { status: 404 });
  const secret = process.env.WEBHOOK_SECRET;
  if (secret && req.headers.get("x-webhook-secret") !== secret)
    return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });
  if (!secret && process.env.NODE_ENV === "production")
    return NextResponse.json({ error: "WEBHOOK_SECRET tanimli degil" }, { status: 503 });

  const channelId = new URL(req.url).searchParams.get("channelId");
  const ch = channelId ? await db.channel.findFirst({ where: { id: channelId, type: kind } }) : null;
  if (!ch) return NextResponse.json({ error: "channelId gerekli" }, { status: 400 });

  const msgs = getConnector(kind).parseWebhook(await req.json().catch(() => null));
  for (const m of msgs) await ingestMessage(ch.businessId, ch.id, m);
  return NextResponse.json({ ok: true, count: msgs.length });
}
