import { NextResponse } from "next/server";
import { getBusiness } from "@/app/api/inbox/session";
import { googleAuthUrl } from "@/lib/connectors/google";
import { instagramAuthUrl } from "@/lib/connectors/instagram";
import { makeState } from "@/lib/connectors/state";

/** OAuth baslatir: yetkilendirme sayfasina yonlendirir. Anahtar yoksa ayarlara geri doner. */
export async function GET(req: Request, { params }: { params: Promise<{ channel: string }> }) {
  const { channel } = await params;
  const b = await getBusiness();
  if (!b) return NextResponse.redirect(new URL("/giris", req.url));
  const state = makeState(b.id);
  const url = channel === "instagram" ? instagramAuthUrl(state) : channel === "google" ? googleAuthUrl(state) : null;
  if (!url) return NextResponse.redirect(new URL(`/app/ayarlar?kanal=${channel}&durum=mock`, req.url));
  return NextResponse.redirect(url);
}
