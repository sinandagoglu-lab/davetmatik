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

## Klasör yapısı
Ayrıntılı açıklama için **ARCHITECTURE.md**.

## Sonraki adımlar
Ödeme (iyzico/PayTR), WhatsApp Business API ile otomatik gönderim/hatırlatma, masa planı, QR ile giriş, PostgreSQL'e geçiş, mobil uygulama.
