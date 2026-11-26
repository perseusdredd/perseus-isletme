import test from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { makeState, readState } from "./state";
import { verifyMetaSignature, verifyWebhookChallenge, withinReplyWindow, instagramConnector, instagramAuthUrl } from "./instagram";

test("24 saat penceresi", () => {
  const now = new Date("2026-01-02T12:00:00Z");
  assert.equal(withinReplyWindow(new Date("2026-01-01T13:00:00Z"), now), true);
  assert.equal(withinReplyWindow(new Date("2026-01-01T11:59:00Z"), now), false);
  assert.equal(withinReplyWindow(null, now), false);
});

test("OAuth state imzasi", () => {
  const s = makeState("biz1");
  assert.equal(readState(s), "biz1");
  assert.equal(readState(s.replace("biz1", "biz2")), null);
  assert.equal(readState(s, -1), null);
});

test("hub.challenge dogrulama", () => {
  process.env.INSTAGRAM_VERIFY_TOKEN = "tok";
  const ok = new URLSearchParams({ "hub.mode": "subscribe", "hub.verify_token": "tok", "hub.challenge": "123" });
  assert.equal(verifyWebhookChallenge(ok), "123");
  const bad = new URLSearchParams({ "hub.mode": "subscribe", "hub.verify_token": "x", "hub.challenge": "123" });
  assert.equal(verifyWebhookChallenge(bad), null);
});

test("Meta imza", () => {
  process.env.INSTAGRAM_APP_SECRET = "sec";
  const body = '{"a":1}';
  const sig = "sha256=" + createHmac("sha256", "sec").update(body).digest("hex");
  assert.equal(verifyMetaSignature(body, sig), true);
  assert.equal(verifyMetaSignature(body, "sha256=00"), false);
  assert.equal(verifyMetaSignature(body, null), false);
});

test("Instagram webhook ayristirma: echo atlanir", () => {
  const out = instagramConnector.parseWebhook({
    entry: [{ messaging: [
      { sender: { id: "u1" }, message: { text: "selam" } },
      { sender: { id: "me" }, message: { text: "yanit", is_echo: true } },
    ] }],
  });
  assert.equal(out.length, 1);
  assert.equal(out[0].body, "selam");
});

import { createHmac as hmac } from "node:crypto";
import { parseWhatsapp, phoneNumberIds, verifyWhatsappSignature, verifyWhatsappChallenge, withinWhatsappWindow } from "./whatsapp";

const waPayload = {
  entry: [{ changes: [{ value: {
    metadata: { phone_number_id: "111" },
    contacts: [{ wa_id: "905551112233", profile: { name: "Ali" } }],
    messages: [
      { from: "905551112233", timestamp: "1767225600", type: "text", text: { body: "Merhaba" } },
      { from: "905551112233", type: "image" },
    ],
  } }] }],
};

test("WhatsApp webhook ayristirma", () => {
  const m = parseWhatsapp(waPayload);
  assert.equal(m.length, 1);
  assert.equal(m[0].externalConversationId, "905551112233");
  assert.equal(m[0].contactName, "Ali");
  assert.equal(m[0].body, "Merhaba");
  assert.deepEqual(phoneNumberIds(waPayload), ["111"]);
  assert.equal(parseWhatsapp(waPayload, "999").length, 0);
});

test("WhatsApp imza, challenge ve 24 saat", () => {
  process.env.WHATSAPP_APP_SECRET = "s";
  process.env.WHATSAPP_VERIFY_TOKEN = "tok";
  const raw = JSON.stringify(waPayload);
  const sig = "sha256=" + hmac("sha256", "s").update(raw).digest("hex");
  assert.equal(verifyWhatsappSignature(raw, sig), true);
  assert.equal(verifyWhatsappSignature(raw + "x", sig), false);
  assert.equal(verifyWhatsappSignature(raw, null), false);
  const ok = new URLSearchParams({ "hub.mode": "subscribe", "hub.verify_token": "tok", "hub.challenge": "42" });
  assert.equal(verifyWhatsappChallenge(ok), "42");
  const now = new Date("2026-01-02T12:00:00Z");
  assert.equal(withinWhatsappWindow(new Date("2026-01-01T13:00:00Z"), now), true);
  assert.equal(withinWhatsappWindow(new Date("2026-01-01T11:00:00Z"), now), false);
});

test("Instagram Unified login adresi: config_id ile, scope olmadan", () => {
  process.env.INSTAGRAM_APP_ID = "123";
  process.env.INSTAGRAM_CONFIG_ID = "456";
  process.env.APP_URL = "https://ornek.test";
  const u = new URL(instagramAuthUrl("st")!);
  assert.equal(u.origin + u.pathname, "https://www.facebook.com/dialog/oauth");
  assert.equal(u.searchParams.get("client_id"), "123");
  assert.equal(u.searchParams.get("config_id"), "456");
  assert.equal(u.searchParams.get("override_default_response_type"), "true");
  assert.equal(u.searchParams.get("redirect_uri"), "https://ornek.test/api/connect/instagram/callback");
  assert.equal(u.searchParams.has("scope"), false);
  delete process.env.INSTAGRAM_CONFIG_ID;
  assert.equal(instagramAuthUrl("st"), null);
});

import { cronAuthorized } from "./google-sync";
test("cron yetkisi: sır yoksa ya da yanlışsa reddedilir", () => {
  assert.equal(cronAuthorized("Bearer abc", "abc"), true);
  assert.equal(cronAuthorized("Bearer yanlis", "abc"), false);
  assert.equal(cronAuthorized(null, "abc"), false);
  assert.equal(cronAuthorized("Bearer ", ""), false);
  assert.equal(cronAuthorized("Bearer undefined", undefined), false);
});
