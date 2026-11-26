import type { ChannelKind } from "./types";

export const appUrl = () => (process.env.APP_URL ?? "http://localhost:3000").replace(/\/$/, "");

export const instagramEnv = () => ({
  appId: process.env.INSTAGRAM_APP_ID,
  appSecret: process.env.INSTAGRAM_APP_SECRET,
  configId: process.env.INSTAGRAM_CONFIG_ID,
  verifyToken: process.env.INSTAGRAM_VERIFY_TOKEN ?? process.env.WEBHOOK_SECRET,
  devToken: process.env.INSTAGRAM_ACCESS_TOKEN,
});

export const whatsappEnv = () => ({
  appSecret: process.env.WHATSAPP_APP_SECRET,
  verifyToken: process.env.WHATSAPP_VERIFY_TOKEN ?? process.env.WEBHOOK_SECRET,
  devToken: process.env.WHATSAPP_ACCESS_TOKEN,
  devPhoneId: process.env.WHATSAPP_PHONE_NUMBER_ID,
});

export const googleEnv = () => ({
  clientId: process.env.GOOGLE_BUSINESS_CLIENT_ID,
  clientSecret: process.env.GOOGLE_BUSINESS_CLIENT_SECRET,
});

/** Gercek OAuth uygulama anahtarlari tanimli mi? Degilse kanal mock modda calisir. */
export function isLiveConfigured(type: ChannelKind): boolean {
  if (type === "INSTAGRAM") {
    const e = instagramEnv();
    return Boolean(e.appId && e.appSecret && e.configId);
  }
  if (type === "GOOGLE") {
    const e = googleEnv();
    return Boolean(e.clientId && e.clientSecret);
  }
  return false;
}

export function redirectUri(kind: "instagram" | "google") {
  return `${appUrl()}/api/connect/${kind}/callback`;
}
