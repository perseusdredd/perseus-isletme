import type { Metadata } from "next";
import { LegalPage, ContactLine } from "@/components/marketing/legal";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Gizlilik Politikası | Perseus İşletme" };

export default function GizlilikPage() {
  return (
    <LegalPage title="Gizlilik Politikası" updated="9 Aralık 2026">
      <p>
        Perseus İşletme, yerel işletmelerin yorum, mesaj ve sosyal medya yönetimine yardım eden yapay zekâ destekli bir
        hizmettir. Bu sayfa hangi verileri topladığımızı, neden kullandığımızı ve nasıl silebileceğinizi anlatır.
      </p>

      <h2>Topladığımız veriler</h2>
      <ul>
        <li>Hesap bilgileri: e-posta adresi, ad ve şifrenizin tek yönlü özeti (şifrenin kendisini saklamayız).</li>
        <li>İşletme bilgileri: işletme adı, kategori, şehir, açıklama, telefon ve web sitesi.</li>
        <li>
          Bağladığınız kanallardan (ör. Instagram, Google Business Profile) gelen veriler: hesap adı, size gelen mesajlar
          ve yorumlar, gönderen kullanıcının adı ve mesaj içeriği.
        </li>
        <li>Kanal erişim anahtarları (token). Bunlar yalnızca sizin adınıza işlem yapmak için kullanılır.</li>
        <li>Ajanın hazırladığı taslaklar, onay kararlarınız ve haftalık raporlar.</li>
        <li>
          Kişi hafızası: işletmeye yazan kişilerin yazışmalarından çıkarılan kısa tercih notları (ör. &quot;kısa cevap
          ister&quot;, &quot;kampanya mesajı istemiyor&quot;). Sağlık, din, siyasi görüş, etnik köken gibi özel nitelikli
          kişisel veriler ile telefon, adres ve ödeme bilgileri bu notlara alınmaz.
        </li>
      </ul>

      <h2>Verileri nasıl kullanıyoruz</h2>
      <ul>
        <li>Gelen mesaj ve yorumlara sizin için yanıt taslağı hazırlamak.</li>
        <li>Yanıtları yalnızca sizin onayınızla (veya sizin açtığınız otomasyon seviyesinde) göndermek.</li>
        <li>Haftalık özet raporu üretmek ve hizmeti geliştirmek.</li>
      </ul>
      <p>Verilerinizi satmayız ve reklam amacıyla üçüncü taraflarla paylaşmayız.</p>

      <h2>Üçüncü taraf hizmetler</h2>
      <ul>
        <li>
          Yanıt taslağı üretmek için ilgili mesaj ve işletme bilgileri Anthropic (Claude) yapay zekâ hizmetine gönderilir.
        </li>
        <li>Instagram ve Google bağlantıları, ilgili platformların kendi yetkilendirme (OAuth) sistemiyle çalışır.</li>
        <li>Veriler Türkiye dışında bulunabilen sunucularda işlenebilir.</li>
      </ul>

      <h2>Saklama ve güvenlik</h2>
      <p>
        Veriler erişimi kısıtlı bir sunucuda, şifreli bağlantı (HTTPS) üzerinden işlenir. Hesabınız açık olduğu sürece
        saklanır; silme talebinde aşağıdaki süreler uygulanır.
      </p>

      <h2>Kişi hafızası</h2>
      <p>
        Ajan, bir kişiye daha uygun cevap verebilmek için o kişinin yazışmalarından kısa notlar çıkarır ve her notun
        hangi mesaja dayandığını saklar. İşletme bu notları Kişiler sayfasında görür, düzeltir ya da siler; bir kişinin
        tüm hafızası tek adımda silinebilir. Notlar yalnızca o işletmenin taslaklarında kullanılır, başka işletmelerle
        paylaşılmaz. İşletmeye yazan biri kendisi hakkındaki notların silinmesini isterse işletme bunu Kişiler
        sayfasından yapabilir ya da bize yazabilir.
      </p>

      <h2>Haklarınız ve veri silme</h2>
      <p>
        Verilerinize erişme, düzeltme ve silme hakkınız vardır. Silme adımları için{" "}
        <a className="underline" href="/veri-silme">Veri Silme</a> sayfasına bakın. Diğer sorularınız için: <ContactLine />.
      </p>

      <h2>Değişiklikler</h2>
      <p>Bu politika güncellenirse yeni tarih bu sayfada yayımlanır.</p>
    </LegalPage>
  );
}
