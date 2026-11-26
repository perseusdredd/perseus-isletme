import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { cronAuthorized, syncGoogleChannel } from "@/lib/connectors/google-sync";

export const dynamic = "force-dynamic";

/** Tüm bağlı Google kanallarının yorumlarını çeker. Sunucu cron'u çağırır: Authorization: Bearer <sır>. */
async function run(req: Request) {
  if (!cronAuthorized(req.headers.get("authorization")))
    return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });
  const channels = await db.channel.findMany({
    where: { type: "GOOGLE", active: true, accessToken: { not: null }, externalId: { not: null } },
    select: { id: true, businessId: true, accessToken: true, externalId: true },
  });
  let added = 0;
  let failed = 0;
  for (const ch of channels) {
    try {
      added += await syncGoogleChannel(ch);
    } catch (e) {
      failed++;
      console.error("[cron] google yorumları", ch.id, e instanceof Error ? e.message : e);
    }
  }
  return NextResponse.json({ ok: true, channels: channels.length, added, failed });
}

export const GET = run;
export const POST = run;
