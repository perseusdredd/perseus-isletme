import type { Metadata } from "next";
import { LegalPage, ContactLine } from "@/components/marketing/legal";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Veri Silme | Perseus İşletme" };

export default function VeriSilmePage() {
  return (
    <LegalPage title="Veri Silme Talimatları" updated="18 Kasım 2026">
      <p>Perseus İşletme'de tuttuğumuz verilerinizi aşağıdaki yollardan biriyle sildirebilirsiniz.</p>

      <h2>1. Instagram bağlantısını kaldırma</h2>
      <ul>
        <li>Instagram'da Ayarlar &gt; Uygulamalar ve web siteleri bölümünden Perseus İşletme'yi kaldırın.</li>
        <li>Bu işlem erişim iznini keser; biz de ilgili kanalın erişim anahtarını sileriz.</li>
      </ul>

      <h2>2. Hesabın ve tüm verilerin silinmesi</h2>
      <ul>
        <li>
          Kayıt olduğunuz e-posta adresinden <ContactLine /> adresine "Verilerimi sil" konulu bir e-posta gönderin.
        </li>
        <li>Talebinizi doğruladıktan sonra hesabınızı, işletme bilgilerinizi, bağlı kanalları, mesajları, taslakları ve raporları siler.</li>
        <li>Silme işlemi en geç 30 gün içinde tamamlanır ve size e-posta ile bildirilir.</li>
      </ul>

      <h2>Instagram kullanıcıları için</h2>
      <p>
        Bir işletmeye Instagram'dan mesaj yazdıysanız ve o mesajların silinmesini istiyorsanız, Instagram kullanıcı
        adınızı belirterek aynı adrese yazın. İlgili mesaj kayıtlarını sileriz.
      </p>

      <p>
        Gizlilik politikamız için <a className="underline" href="/gizlilik">Gizlilik Politikası</a> sayfasına bakın.
      </p>
    </LegalPage>
  );
}
