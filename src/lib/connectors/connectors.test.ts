import test from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { makeState, readState } from "./state";
import { verifyMetaSignature, verifyWebhookChallenge, withinReplyWindow, instagramConnector } from "./instagram";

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
