# Davetmatik'i Kebirhost'a (DirectAdmin + Nginx Unit) kurma

SSH gerekmez. Her şey DirectAdmin panelinden yapılır.

Gereken dosyalar (`npm run build` yerine `kurulum/paketle.sh` ile üretilir):

| Dosya | Ne işe yarar |
|---|---|
| `davetmatik-test.zip` | 2 KB'lık test uygulaması: sunucunun Davetmatik'i çalıştırıp çalıştıramayacağını söyler |
| `davetmatik-AAAAGGAA.zip` | Davetmatik'in kendisi (yaklaşık 26 MB; açılınca 70 MB) |

Örneklerde alt alan adı `davet.dagoglucigkofte.com`, DirectAdmin kullanıcı adı `KULLANICI` olarak geçer.

---

## 1. Aşama — Uyumluluk testi (10 dakika)

1. **Alt alan adı aç:** DirectAdmin → *Alt Etki Alanları* → `davet` ekle.
2. **Klasör oluştur:** *Dosya Yöneticisi* → `domains/dagoglucigkofte.com/` içine `davetmatik-test` klasörü.
   `public_html` içine **koyma**.
3. **Yükle ve aç:** `davetmatik-test.zip` dosyasını bu klasöre yükle, sağ tık → *Çıkart*.
   Klasörde doğrudan `app.js` ve `package.json` görünmeli (iç içe klasör olmamalı).
4. **Uygulama oluştur:** *Gelişmiş Özellikler → Nginx Unit → Uygulama ekle*
   - Tür: **Node.js**
   - Ad: `davetmatik-test`
   - Çalışma klasörü: `/home/KULLANICI/domains/dagoglucigkofte.com/davetmatik-test`
   - Betik: `app.js`
   - Argümanlar: boş
5. **Yönlendirme (Route) oluştur:** uygulamayı `davet.dagoglucigkofte.com` adresine bağla.
6. **Sonuca bak:** tarayıcıda `https://davet.dagoglucigkofte.com` aç.
   - Sayfa açılırsa raporu oku (aşağıdaki tabloya göre).
   - **503 / hata** verirse: Dosya Yöneticisi'nde `davetmatik-test/tani.txt` dosyasını aç. Uygulama başlayabildiyse rapor oraya yazılır.
     Dosya hiç oluşmadıysa Unit uygulamayı hiç başlatamamıştır.

### Raporun anlamı

| Satır | İstenen | Değilse |
|---|---|---|
| Node.js sürümü | **UYGUN (22.13+)** | Kebirhost'tan Node.js 22.13+ istenir |
| node:sqlite | **CALISIYOR** | Node sürümü eski; yukarıdaki ile aynı |
| Diske yazma | **CALISIYOR** | Klasör izinleri; Kebirhost'a sorulur |
| Platform / glibc | linux x64, glibc 2.28+ | Görsel küçültme (sharp) çalışmayabilir |
| unit-http modulu | bir dosya yolu (HATA değil) | **Gerekli.** Kebirhost'tan Unit'in Node.js modülünü (unit-http) uygulamaya erişilebilir yapması istenir |
| Nginx Unit altinda mi | EVET | Uygulama Unit dışında çalışıyor demektir; panel ayarına bakılır |

---

## 2. Aşama — Davetmatik'i kurma

1. *Dosya Yöneticisi* → `domains/dagoglucigkofte.com/` içine `davetmatik` klasörü.
2. `davetmatik-AAAAGGAA.zip` dosyasını yükle ve çıkart.
   Klasörde `baslat.js`, `server.js`, `node_modules`, `public`, `.next` olmalı.
3. `ayarlar.env.ornek` dosyasını kopyala, adını `ayarlar.env` yap ve düzenle:
   ```
   PUBLIC_BASE_URL=https://davet.dagoglucigkofte.com
   ```
4. Nginx Unit'te test uygulamasını düzenle (veya yenisini oluştur):
   - Çalışma klasörü: `/home/KULLANICI/domains/dagoglucigkofte.com/davetmatik`
   - Betik: `baslat.js`
5. `https://davet.dagoglucigkofte.com/api/saglik` adresi `{"ok":true,...}` göstermeli.
6. `https://davet.dagoglucigkofte.com/kayit` adresinden hesap açılır.

Veriler (veritabanı + yüklenen görseller) `davetmatik/veri/` klasöründe durur.
Başlatma hatası olursa `davetmatik/veri/baslatma-hatasi.txt` dosyasına yazılır.

## Güncelleme

1. **Önce yedek:** `davetmatik/veri/` klasörünü indir (veya sıkıştırıp sakla).
2. Yeni zip'i yükle, üzerine çıkart. `veri/` ve `ayarlar.env` korunur; zip bunları içermez.
3. Nginx Unit'te uygulamayı yeniden başlat.

## Test edildi

Paket, Kebirhost'un kullandığı Nginx Unit (1.34) altında Node.js 22 ile çalıştırıldı ve 33 uçtan uca testin hepsini geçti
(kayıt, etkinlik, davetiye, LCV, afiş yükleme, sırayla gönderim). `baslat.js` Unit'i kendisi algılar:

- Node'un http modülünü Unit'inkiyle değiştirir (panelde "Argümanlar" boş kalabilir),
- Next.js'in kendine yaptığı istekleri `PUBLIC_BASE_URL` adresine yönlendirir (bu yüzden o satır **zorunlu**),
- Paket Next.js sıkıştırması kapalı derlenir (Unit altında bozuk yanıt üretiyordu).

## Dikkat

- Yükleme sınırı: afiş yüklemeleri 6 MB'a kadar. Unit'in varsayılan istek sınırı 8 MB'tır;
  büyük afişlerde "413" hatası görülürse Kebirhost'tan `max_body_size` değerinin artırılması istenir.

- Disk: paket ~70 MB; yüklenen afiş ve fotoğraflar zamanla büyür. Hesapta ~1,2 GB boş yer var.
- `ayarlar.env` WhatsApp anahtarı gibi gizli bilgiler içerebilir; `public_html` içine koymayın, kimseyle paylaşmayın.
- Unit Next.js'i başlatamazsa (sayfa 503, `tani.txt` "UYGUN" diyor ama Davetmatik açılmıyor):
  Kebirhost destek talebine bu dosyayı ve `veri/baslatma-hatasi.txt` içeriğini ekleyin.
