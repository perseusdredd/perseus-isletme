import { NextResponse } from "next/server";
import { ensureChannel, ingestMessage } from "@/lib/connectors/service";
import { fakeMessage } from "@/lib/connectors/mock";
import { getBusiness } from "../session";

export const dynamic = "force-dynamic";

/** Giris yapmis isletmeye sahte gelen mesaj uretir (Google yorumu veya Instagram DM). */
async function handle() {
  const b = await getBusiness();
  if (!b) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });
  const m = fakeMessage();
  const kind = m.externalConversationId.startsWith("mock-g-") ? "GOOGLE" : "INSTAGRAM";
  const ch = await ensureChannel(b.id, kind);
  const msg = await ingestMessage(b.id, ch.id, m);
  return NextResponse.json({ ok: true, messageId: msg.id });
}

export const POST = handle;
export const GET = handle;
