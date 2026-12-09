# Perseus İşletme

Yerel işletmeler için yapay zekâ destekli yorum, mesaj ve sosyal medya yönetimi.

Perseus, işletmeye gelen Instagram mesajlarını, WhatsApp mesajlarını ve Google yorumlarını tek bir gelen kutusunda toplar. Bir yapay zekâ "çırak" bu mesajlara yanıt taslağı hazırlar. Çırak işe "izleyen" olarak başlar; işletme sahibi taslakları onayladıkça daha fazla yetki kazanır.

Canlı adres: https://isletme.numanbayram.com

## Özellikler

- **Gelen kutusu:** Instagram, WhatsApp ve Google yorumları tek ekranda, canlı güncellenir.
- **Çırak taslakları:** Her gelen mesaj için işletmenin tonuna uygun bir yanıt taslağı (Claude API).
- **Çıraklık seviyeleri:** Her modül (yorumlar, sosyal medya, reklam) kendi seviyesinde ilerler:
  1. İzler: yalnızca öneri sunar, hiçbir şey göndermez.
  2. Hazırlar: taslağı hazırlar, işletme onaylayınca gönderilir.
  3. Yapar: kuralı belli işleri kendisi yapar, istisnaları işletmeye bırakır.
  4. Yürütür: akışı yürütür, işletme haftalık raporu denetler.

  Çok red ya da hata olursa seviye kendiliğinden bir basamak düşer.
- **Kişi hafızası:** Çırak her kişinin yazışmalarından kısa tercih notları çıkarır (hitap, uzunluk, sevdikleri, istemedikleri) ve taslakları buna göre kişiselleştirir. Notlar Kişiler sayfasında görülür, düzenlenir ve silinir. Özel nitelikli kişisel veriler ile iletişim ve ödeme bilgileri not alınmaz.
- **Haftalık rapor:** Gelen mesajlar, puan dağılımı, onay ve red sayıları.
- **Yönetim paneli:** Yalnızca admin hesabının açabildiği `/yonetim` sayfası. Her işletmenin bu ayki mesaj, onay oranı, token kullanımı ve tahmini yapay zekâ maliyeti görünür. İşletmeye özel Claude API anahtarı girilebilir; anahtar denenip AES-256-GCM ile şifreli saklanır, girilmezse ortak anahtar kullanılır.
- **Gizlilik ve veri silme sayfaları:** `/gizlilik` ve `/veri-silme`.

## Teknolojiler

- Next.js (App Router), React, TypeScript
- Prisma ve PostgreSQL
- Auth.js (e-posta ve şifre, bcrypt)
- Tailwind CSS
- Anthropic Claude API (taslaklar ve kişi hafızası)
- Meta Graph API (Instagram, WhatsApp Cloud API), Google Business Profile API
- Docker Compose ve Caddy ile kendi sunucuda çalışır

## Kurulum

```bash
npm install
cp .env.example .env      # değerleri doldurun
npm run db:local          # yerel Postgres (port 54329)
npm run db:migrate
npm run dev
```

Hiçbir dış anahtar zorunlu değildir. `ANTHROPIC_API_KEY` yoksa çırak sahte (kural tabanlı) taslak üretir ve kişi hafızası öğrenmez. Instagram, WhatsApp ve Google anahtarları yoksa kanallar deneme modunda çalışır; Gelen kutusundaki "Deneme mesajı üret" ile denenebilir.

## Komutlar

| Komut | Açıklama |
| --- | --- |
| `npm run dev` | Geliştirme sunucusu |
| `npm run build` | Prisma istemcisi ve üretim derlemesi |
| `npm test` | Birim testleri (çıraklık kuralları, bağlayıcılar, kişi hafızası) |
| `npm run smoke` | Uçtan uca duman testi (Playwright; uygulama `localhost:3100`'de çalışıyor olmalı) |
| `npm run db:local` | Gömülü yerel PostgreSQL |
| `npm run db:migrate` | Veritabanı geçişleri |

## Klasör yapısı

```
prisma/                 Veritabanı şeması ve geçişler
src/app/(marketing)/    Tanıtım, gizlilik ve veri silme sayfaları
src/app/(auth)/         Giriş ve kayıt
src/app/app/            Panel: Bugün, Gelen kutusu, Kişiler, Çıraklık, Haftalık rapor, Ayarlar
src/app/api/            Gelen kutusu, kanal bağlama, webhook ve zamanlanmış işler
src/lib/agent/          Taslak üretimi, kişi hafızası, haftalık rapor, iş akışı
src/lib/connectors/     Kanal bağlayıcıları: mock, instagram, whatsapp, google
src/lib/apprenticeship.ts  Çıraklık seviyesi kuralları
scripts/                Yerel veritabanı, duman testi, yedekleme
```

Mimari: `Kanal → Konuşma → Mesaj`. Çırak kanalı bilmez; her kanal `src/lib/connectors/` altında bir bağlayıcıdır. Konuşmalar kişilere bağlanır, kişi notları `Contact` ve `ContactNote` tablolarında tutulur.

## Ortam değişkenleri

| Değişken | Anlamı |
| --- | --- |
| `DATABASE_URL` | PostgreSQL bağlantısı |
| `AUTH_SECRET`, `AUTH_TRUST_HOST` | Auth.js oturum ayarları |
| `APP_URL` | Dışarıdan erişilen adres; OAuth dönüş adresleri bundan üretilir |
| `SIGNUP_CODE` | Kayıt için davet kodu (boşsa kayıt açık) |
| `ANTHROPIC_API_KEY` | Ortak Claude API anahtarı (işletmenin kendi anahtarı yoksa kullanılır) |
| `ADMIN_EMAILS` | Yönetim paneline (`/yonetim`) girebilen e-postalar, virgülle ayrılır |
| `DATA_ENCRYPTION_KEY` | Veritabanındaki gizli değerler için 32 baytlık anahtar (base64). Boşsa `AUTH_SECRET`'tan türetilir |
| `WEBHOOK_SECRET` | Zamanlanmış işlerin ve webhook doğrulamasının ortak sırrı |
| `INSTAGRAM_APP_ID`, `INSTAGRAM_APP_SECRET`, `INSTAGRAM_VERIFY_TOKEN` | Meta uygulaması (Instagram) |
| `WHATSAPP_APP_SECRET`, `WHATSAPP_VERIFY_TOKEN` | WhatsApp Cloud API webhook imzası ve doğrulaması |
| `GOOGLE_BUSINESS_CLIENT_ID`, `GOOGLE_BUSINESS_CLIENT_SECRET` | Google OAuth istemcisi |

Gizli değerler yalnızca `.env` dosyasında durur ve depoya girmez.

## Kanallar

### Instagram

- OAuth dönüşü: `{APP_URL}/api/connect/instagram/callback`
- Webhook: `{APP_URL}/api/webhooks/instagram` (GET ile `hub.challenge` doğrulaması, POST ile `X-Hub-Signature-256` imza kontrolü)
- Bir konuşmaya kullanıcının son mesajından sonra 24 saat içinde yanıt verilebilir. Süre dolduysa gönderim reddedilir.

Meta uygulama incelemesi:

1. developers.facebook.com'da "Business" türünde uygulama oluşturun ve "Instagram API with Instagram Login" ürününü ekleyin.
2. İşletmenin Instagram hesabı profesyonel hesap olmalıdır. İnceleme öncesinde yalnızca uygulamada rolü olan (test kullanıcısı) hesaplar bağlanabilir.
3. OAuth yönlendirme adresine ve webhook alanına yukarıdaki adresleri girin; `messages` alanına abone olun.
4. İşletme doğrulamasını tamamlayın (Business Manager > Güvenlik Merkezi).
5. App Review'da `instagram_business_basic` ve `instagram_business_manage_messages` izinlerini kullanımı gösteren ekran kayıtlarıyla isteyin.
6. Gizlilik politikası, veri silme adresi ve uygulama simgesini ekleyip uygulamayı canlı moda alın.

### WhatsApp (Cloud API)

1. Meta uygulamasına WhatsApp ürününü ekleyin.
2. Business Settings > System Users ile kalıcı erişim anahtarı üretin (`whatsapp_business_messaging`, `whatsapp_business_management`).
3. Webhook: `{APP_URL}/api/webhooks/whatsapp`, `messages` alanına abone olun.
4. Uygulamada Ayarlar > WhatsApp bölümüne Phone Number ID ve erişim anahtarını girin.

Serbest metin yanıtı müşterinin son mesajından sonra 24 saat içinde gönderilebilir; sonrası için şablon mesaj gerekir.

### Google yorumları

Yorumlar webhook ile gelmez; `/api/cron/google-reviews` ucu (Bearer `WEBHOOK_SECRET`) sunucudaki zamanlanmış görevle 30 dakikada bir çağrılır. Gerçek bağlantı için Google Business Profile API erişim başvurusunun onaylanması gerekir. Onay sonrası OAuth dönüş adresi: `{APP_URL}/api/connect/google/callback`, kapsam: `https://www.googleapis.com/auth/business.manage`.

## Sunucuda çalıştırma

Uygulama Docker Compose ile PostgreSQL ve uygulama konteyneri olarak çalışır; Caddy otomatik HTTPS sağlar. Veritabanı geçişleri konteyner açılırken `prisma migrate deploy` ile uygulanır. `scripts/backup-db.sh` her gece veritabanı yedeği alır ve son 14 yedeği saklar.
