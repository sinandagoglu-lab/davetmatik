# Davetmatik — MVP

Dijital davetiye + LCV (katılım bildirimi) platformu. Bireysel kullanıcılar ve organizasyon firmaları için.

## Çalıştırma

```bash
npm install
npm run build && npm start      # http://localhost:3000
# geliştirme için: npm run dev
# her değişiklikten sonra: npm run check   (tip kontrolü + birim testleri + derleme)
```

Docker ile: `docker build -t davetmatik . && docker run -p 3000:3000 -v davetmatik-data:/data davetmatik`
Ayarlar için `.env.example` dosyasına bakın. Kodun düzeni ve yeni özelliklerin nereye ekleneceği: **ARCHITECTURE.md**.

Gereksinim: Node.js 22.5+ (dahili SQLite kullanılır, ek veritabanı kurulumu gerekmez).
Veriler `data/` klasöründe tutulur (`davetmatik.db` + `uploads/`).
Canlı ortamda paylaşım linklerinin doğru alan adıyla üretilmesi için `PUBLIC_BASE_URL=https://davetmatik.com` ayarlayın.

## Özellikler
- Kayıt / giriş: **Bireysel** veya **Firma** hesabı (firma: müşteri adı/telefonu, çoklu etkinlik paneli, arama)
- Etkinlik türleri: düğün, nişan, söz, kına, sünnet, doğum günü, mevlit, kurumsal, **sınav / yarışma**
- **6 davetiye teması** (Gül, Kum, Beyaz, Zümrüt, Lacivert, Klasik) — renkler + desenli zemin, tüm davetiyelerde
- **Sınav / yarışma davetiyesi:** başvuru resmî sitede yapılır (başvuru linki); davetiyede Genel / Kategoriler / Takvim / Ödüller / Başvuru sekmeleri, geri sayım, kategori seçimi, "Başvurumu yaptım" bildirimi. Hazır şablon: `/panel/yeni?sablon=siyer2027`
- Etkinlik paneli sekmeleri: **Davetliler** (kategori/durum filtreleri), **Hatırlatmalar** (tarihe göre hazır WhatsApp mesajları, kişiye özel tek tık gönderim), **İstatistik**
- **Tasarım düzenleyici** (`public/editor.html`): fotoğraf arka planı, 6 şablon, 5 paylaşım boyutu, kolay/serbest mod (yazıları sürükle)
- Davetli listesi: tek tek veya Excel'den yapıştırarak toplu ekleme
- Her davetliye **kişiye özel link** ("Sayın Yılmaz Ailesi"), WhatsApp'a hazır mesajla tek tık gönderim
- Takip: gönderildi / açtı / cevap verdi zamanları
- Misafir sayfası (mobil): davetiye görseli, geri sayım, takvime ekle (.ics), yol tarifi, LCV formu, cevabı değiştirme
- **Açık LCV**: listede olmayanlar genel linkten kendini ekleyebilir; son cevap tarihi
- Organizatör telefonla gelen cevabı elle işleyebilir; Excel (CSV) dışa aktarım
- WhatsApp link önizlemesi (Open Graph görseli)
- **Uygulama içi kılavuz:** her sayfada ilk girişte otomatik açılan tanıtım turu (ilgili bölümü vurgulayan kartlar), kapatılabilir ipucu kartları, Yardım menüsü ve `/kilavuz` kullanım kılavuzu sayfası

## İsteğe bağlı: WhatsApp Business API ile tam otomatik gönderim
Varsayılan gönderim **Sırayla gönder** ekranıdır: organizatör her numara için "WhatsApp'ta gönder"e basar (wa.me linki, ücretsiz).
Resmî **WhatsApp Business Cloud API** (Meta Graph API) ayarlanırsa aynı ekranda **Otomatik (WhatsApp Business API)** modu açılır:
tek tuşla liste sırayla, mesajlar arasında bekleyerek (varsayılan 3 sn) sunucudan gönderilir; durdurulabilir, hatalar kişi bazında gösterilir.
Ayarlanmazsa her şey eskisi gibi çalışır. Gayriresmî WhatsApp otomasyonu (whatsapp-web.js, Baileys vb.) kullanılmaz.

Ortam değişkenleri (veritabanına yazılmaz, depoya eklemeyin):

| Değişken | Açıklama |
|---|---|
| `WHATSAPP_TOKEN` | Kalıcı (system user) erişim anahtarı — zorunlu |
| `WHATSAPP_PHONE_NUMBER_ID` | Gönderen numaranın Phone number ID'si — zorunlu |
| `WHATSAPP_TEMPLATE` | Meta'da **onaylı** mesaj şablonunun adı — zorunlu (24 saat penceresi dışındaki işletme mesajları şablon olmak zorunda) |
| `WHATSAPP_TEMPLATE_LANG` | Şablon dil kodu, varsayılan `tr` |
| `WHATSAPP_API_VERSION` | Graph API sürümü, varsayılan `v21.0` |

Üç zorunlu değişkenden biri eksikse özellik "kurulmadı" sayılır. Şablon gövdesi **iki değişken** içermelidir
(kategori: Utility veya Marketing; değişkenler satır sonu içeremez):

```
Merhaba {{1}}, sizi etkinliğimize davet ediyoruz. Kişisel davetiyeniz ve katılım bildirimi için: {{2}}
```

- `{{1}}` = davetli adı (aynı numarada birden fazla kişi varsa adlar virgülle: "Ali Yılmaz, Ayşe Yılmaz")
- `{{2}}` = kişisel link (birden fazla kişide: "Ali Yılmaz: https://… · Ayşe Yılmaz: https://…")

Hatırlatmalar da aynı şablonla gider, bu yüzden şablon metnini genel tutun. Meta konuşma başına ücretlendirir.
Başarılı gönderimde davetli "Gönderildi" olur ve mesaj kimliği (`guests.wa_msg_id`) saklanır; hata `guests.wa_error`'a yazılır.
Hız sınırı (130429 / 131056) gelirse gönderim bekleyip yeniden dener.

## Klasör yapısı
Ayrıntılı açıklama için **ARCHITECTURE.md**.

## Sonraki adımlar
Ödeme (iyzico/PayTR), WhatsApp mesaj durumu (webhook: iletildi/okundu), masa planı, QR ile giriş, PostgreSQL'e geçiş, mobil uygulama.
