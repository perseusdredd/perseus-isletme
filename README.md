# Perseus

Yerel esnaf icin yapay zeka destekli yorum, mesaj ve sosyal medya yonetimi. Next.js (App Router) + Prisma + Postgres + Auth.js + Tailwind.

## Kurulum

```bash
npm install
cp .env.example .env      # degerleri doldurun
npm run db:local          # yerel Postgres (veya Neon DATABASE_URL)
npm run db:migrate
npm run dev
npm test
```

Hicbir dis anahtar zorunlu degildir. `ANTHROPIC_API_KEY` yoksa ajan sahte yanit uretir; Instagram/Google anahtarlari yoksa kanallar mock modda calisir.

## Kanallar

Mimari: `Channel -> Conversation -> Message`. Ajan kanali bilmez; her kanal `src/lib/connectors/` altindaki bir baglayicidir (`mock`, `instagram`, `google`).

Ayarlar > "Kanallari bagla" bolumunde her kanalin durumu (Bagli / Bagli degil) gorunur. Uygulama anahtari yoksa "Mock modda" uyarisi cikar ve kanal demo olarak acilabilir.

| Ortam degiskeni | Anlami |
| --- | --- |
| `APP_URL` | Disaridan erisilen adres, OAuth donus adresleri bundan uretilir |
| `INSTAGRAM_APP_ID`, `INSTAGRAM_APP_SECRET` | Meta uygulamasi |
| `INSTAGRAM_VERIFY_TOKEN` | Webhook dogrulama jetonu (bos ise `WEBHOOK_SECRET`) |
| `GOOGLE_BUSINESS_CLIENT_ID`, `GOOGLE_BUSINESS_CLIENT_SECRET` | Google OAuth istemcisi |

Adresler:

- Instagram OAuth donusu: `{APP_URL}/api/connect/instagram/callback`
- Google OAuth donusu: `{APP_URL}/api/connect/google/callback`
- Instagram webhook: `{APP_URL}/api/webhooks/instagram` (GET `hub.challenge` dogrulamasi, POST `X-Hub-Signature-256` imza kontrolu)

Instagram kurali: bir konusmaya, kullanicinin son mesajindan sonra 24 saat icinde yanit verilebilir. Sure dolduysa gonderim reddedilir ve ajan hata olarak kaydeder.

## Meta (Instagram) app review adimlari

1. developers.facebook.com > Uygulama olustur > tur "Business". Instagram urununu ekleyin ("Instagram API with Instagram Login").
2. Isletme Instagram hesabi Professional (Business veya Creator) olmali. Test icin hesabi uygulamada "Instagram Testers" olarak ekleyin; app review olmadan yalnizca rolu olan kullanicilar calisir.
3. Uygulama ayarlarindan `INSTAGRAM_APP_ID` ve `INSTAGRAM_APP_SECRET` degerlerini alin.
4. "OAuth redirect URI" alanina `{APP_URL}/api/connect/instagram/callback` ekleyin.
5. Webhooks: callback URL `{APP_URL}/api/webhooks/instagram`, verify token `INSTAGRAM_VERIFY_TOKEN`; `messages` alanina abone olun.
6. Business Verification: Business Manager > Guvenlik merkezi'nde isletme dogrulamasini tamamlayin (vergi levhasi, ticaret sicil vb.).
7. App Review > izin isteyin: `instagram_business_basic`, `instagram_business_manage_messages`. Her izin icin kullanimi gosteren ekran kaydi (OAuth baglama, gelen mesaj, onayli yanit) ve aciklama yukleyin.
8. Gizlilik politikasi adresi, veri silme adresi ve uygulama simgesi ekleyin; uygulamayi Live moda alin.
9. Onaydan sonra baska isletmelerin hesaplari "Kanallari bagla" ile baglanabilir. Inceleme genelde birkac gun ile birkac hafta surer.

## Google Business Profile API erisim basvurusu

1. console.cloud.google.com'da proje olusturun.
2. Business Profile API erisimi basvuru formunu doldurun (GBP API contact form). Onaylanana kadar kota 0'dir; onay sonrasi kota gelir. Basvuruda dogrulanmis bir Business Profile'iniz ve isletme web siteniz olmali.
3. Onay gelince su API'leri etkinlestirin: My Business Account Management API, My Business Business Information API, Google My Business API (yorumlar `v4` ucu).
4. OAuth izin ekrani: kullanici turu External, kapsam `https://www.googleapis.com/auth/business.manage`. Bu kapsam hassastir; uretim icin Google dogrulamasi gerekir (gizlilik politikasi, alan adi dogrulama, kullanim videosu).
5. Kimlik bilgileri > OAuth istemci kimligi (Web uygulamasi). Yetkili yonlendirme adresi: `{APP_URL}/api/connect/google/callback`.
6. Istemci kimligi ve sirrini `GOOGLE_BUSINESS_CLIENT_ID` / `GOOGLE_BUSINESS_CLIENT_SECRET` olarak ayarlayin.
7. Dogrulama bitene kadar yalnizca "Test users" listesindeki hesaplar baglanabilir.

Google yorumlari webhook ile gelmez; Ayarlar'daki "Yorumlari simdi cek" duzenli cagrilmali (Vercel Cron ile ayni islev eklenebilir). Yanitlanmis yorumlar ajana gonderilmez.

## Guvenlik

Gizli anahtarlar `.env` icinde kalir, repoya girmez. Kanal tokenlari veritabaninda saklanir; uretimde veritabani sifrelemesi veya alan duzeyinde sifreleme onerilir.

## WhatsApp (Cloud API)

1. developers.facebook.com > Uygulama olustur > "Business" > WhatsApp urunu ekleyin. Test numarasi hemen kullanilabilir; app review gerekmez.
2. Business Settings > System Users ile kalici erisim anahtari uretin (`whatsapp_business_messaging`, `whatsapp_business_management`).
3. Ortam degiskenleri: `WHATSAPP_APP_SECRET` (uygulama sirri, webhook imzasi), `WHATSAPP_VERIFY_TOKEN` (bos ise `WEBHOOK_SECRET`).
4. Webhooks > WhatsApp: callback `{APP_URL}/api/webhooks/whatsapp`, verify token yukaridaki deger, `messages` alanina abone olun.
5. Uygulamada Ayarlar > WhatsApp: Phone Number ID ve erisim anahtarini girin. Anahtar Graph API ile dogrulanir.

Kural: serbest metin yaniti musterinin son mesajindan sonra 24 saat icinde gonderilebilir; sonrasi icin sablon mesaj gerekir (henuz yok).
