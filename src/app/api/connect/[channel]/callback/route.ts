import { NextResponse } from "next/server";
import { appUrl } from "@/lib/connectors/config";
import { getBusiness } from "@/app/api/inbox/session";
import { db } from "@/lib/db";
import { exchangeGoogleCode } from "@/lib/connectors/google";
import { exchangeInstagramCode } from "@/lib/connectors/instagram";
import { readState } from "@/lib/connectors/state";

/** OAuth donus adresi: code'u token'a cevirir, kanali kaydeder. */
export async function GET(req: Request, { params }: { params: Promise<{ channel: string }> }) {
  const { channel } = await params;
  const u = new URL(req.url);
  const back = (durum: string) => NextResponse.redirect(new URL(`/app/ayarlar?kanal=${channel}&durum=${durum}`, appUrl()));

  const b = await getBusiness();
  if (!b) return NextResponse.redirect(new URL("/giris", appUrl()));
  if (readState(u.searchParams.get("state")) !== b.id) {
    console.error(`[${channel}] state uyuşmadı`);
    return back("hata");
  }
  const code = u.searchParams.get("code");
  if (!code || u.searchParams.get("error")) {
    console.error(`[${channel}] iptal/hata:`, u.searchParams.get("error"), u.searchParams.get("error_reason"), u.searchParams.get("error_description"));
    return back("iptal");
  }

  if (channel === "instagram") {
    const r = await exchangeInstagramCode(code);
    if (!r.ok) return back("hata");
    const data = {
      label: r.username ? `Instagram @${r.username}` : "Instagram",
      externalId: r.userId,
      accountName: r.username ?? null,
      accessToken: r.token,
      tokenExpiresAt: r.expiresAt,
      active: true,
    };
    const found = await db.channel.findFirst({ where: { businessId: b.id, type: "INSTAGRAM" } });
    if (found) await db.channel.update({ where: { id: found.id }, data });
    else await db.channel.create({ data: { ...data, businessId: b.id, type: "INSTAGRAM" } });
    return back("bagli");
  }

  if (channel === "google") {
    const r = await exchangeGoogleCode(code);
    if (!r.ok) return back("hata");
    const found = await db.channel.findFirst({ where: { businessId: b.id, type: "GOOGLE" } });
    const data = {
      label: r.locationTitle ? `Google: ${r.locationTitle}` : "Google Yorumları",
      externalId: r.location ?? null,
      accountName: r.locationTitle ?? null,
      accessToken: r.accessToken,
      // Google yenileme tokenini yalnizca ilk onayda verir; varsa eskisini koru.
      refreshToken: r.refreshToken ?? found?.refreshToken ?? null,
      tokenExpiresAt: r.expiresAt,
      active: true,
    };
    if (found) await db.channel.update({ where: { id: found.id }, data });
    else await db.channel.create({ data: { ...data, businessId: b.id, type: "GOOGLE" } });
    return back(r.location ? "bagli" : "konum-yok");
  }

  return back("hata");
}
