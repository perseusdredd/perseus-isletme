import { createCipheriv, createDecipheriv, hkdfSync, randomBytes } from "node:crypto";

/**
 * Veritabaninda saklanan gizli degerler icin AES-256-GCM.
 * Anahtar: DATA_ENCRYPTION_KEY (base64, 32 bayt) varsa o; yoksa AUTH_SECRET'tan HKDF ile turetilir.
 * Dikkat: AUTH_SECRET degisirse (DATA_ENCRYPTION_KEY yokken) eski sifreli degerler acilamaz.
 */
function dataKey(): Buffer {
  const raw = process.env.DATA_ENCRYPTION_KEY;
  if (raw) {
    const k = Buffer.from(raw, "base64");
    if (k.length !== 32) throw new Error("DATA_ENCRYPTION_KEY 32 bayt (base64) olmalı");
    return k;
  }
  const secret = process.env.AUTH_SECRET;
  if (!secret) throw new Error("Şifreleme anahtarı yok: DATA_ENCRYPTION_KEY ya da AUTH_SECRET gerekli");
  return Buffer.from(hkdfSync("sha256", secret, "perseus-data", "perseus-data-v1", 32));
}

/** Biçim: v1.<iv>.<etiket>.<şifreli metin>, hepsi base64url. */
export function encryptSecret(plain: string): string {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", dataKey(), iv);
  const body = Buffer.concat([c.update(plain, "utf8"), c.final()]);
  return ["v1", iv.toString("base64url"), c.getAuthTag().toString("base64url"), body.toString("base64url")].join(".");
}

export function decryptSecret(enc: string): string {
  const [v, iv, tag, body] = enc.split(".");
  if (v !== "v1" || !iv || !tag || !body) throw new Error("Bilinmeyen şifreli değer biçimi");
  const d = createDecipheriv("aes-256-gcm", dataKey(), Buffer.from(iv, "base64url"));
  d.setAuthTag(Buffer.from(tag, "base64url"));
  return Buffer.concat([d.update(Buffer.from(body, "base64url")), d.final()]).toString("utf8");
}
