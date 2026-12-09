import test from "node:test";
import assert from "node:assert/strict";
import { encryptSecret, decryptSecret } from "./crypto";
import { isAdminEmail } from "./admin-email";
import { estimateCost, totalTokens } from "./agent/ai";

process.env.AUTH_SECRET = "test-gizli-deger-yalnizca-test-icin";
delete process.env.DATA_ENCRYPTION_KEY;



test("şifreleme: geri açılır, her seferinde farklı, bozulunca reddedilir", () => {
  const key = "sk-ant-api03-ornek-anahtar-1234567890";
  const a = encryptSecret(key);
  const b = encryptSecret(key);
  assert.notEqual(a, b);
  assert.ok(!a.includes(key));
  assert.equal(decryptSecret(a), key);
  const parts = a.split(".");
  parts[3] = parts[3].slice(0, -2) + (parts[3].endsWith("A") ? "BB" : "AA");
  assert.throws(() => decryptSecret(parts.join(".")));
  assert.throws(() => decryptSecret("v0.x.y.z"));
});

test("şifreleme: DATA_ENCRYPTION_KEY verilince onu kullanır", () => {
  const enc = encryptSecret("deger");
  process.env.DATA_ENCRYPTION_KEY = Buffer.alloc(32, 7).toString("base64");
  assert.throws(() => decryptSecret(enc));
  assert.equal(decryptSecret(encryptSecret("deger")), "deger");
  process.env.DATA_ENCRYPTION_KEY = Buffer.alloc(16, 7).toString("base64");
  assert.throws(() => encryptSecret("x"), /32 bayt/);
  delete process.env.DATA_ENCRYPTION_KEY;
});

test("admin: yalnızca listedeki e-postalar, büyük-küçük harf duyarsız", () => {
  process.env.ADMIN_EMAILS = " Patron@Ornek.com , ikinci@ornek.com";
  assert.equal(isAdminEmail("patron@ornek.com"), true);
  assert.equal(isAdminEmail("IKINCI@ornek.com "), true);
  assert.equal(isAdminEmail("baska@ornek.com"), false);
  assert.equal(isAdminEmail(null), false);
  process.env.ADMIN_EMAILS = "";
  assert.equal(isAdminEmail("patron@ornek.com"), false);
  delete process.env.ADMIN_EMAILS;
  assert.equal(isAdminEmail("patron@ornek.com"), false);
});

test("maliyet tahmini model fiyatlarıyla hesaplanır", () => {
  const rows = [
    { model: "claude-sonnet-5-5", inputTokens: 1_000_000, outputTokens: 100_000, cacheRead: 0, cacheWrite: 0 },
    { model: "bilinmeyen", inputTokens: 500_000, outputTokens: 0, cacheRead: 1_000_000, cacheWrite: 0 },
  ];
  assert.equal(Math.round(estimateCost(rows) * 100) / 100, 4.1);
  assert.equal(totalTokens(rows), 2_600_000);
  assert.equal(estimateCost([]), 0);
});
