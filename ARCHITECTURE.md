# Davetmatik — Mimari

Bu belge kodun nasıl düzenlendiğini ve yeni özelliklerin **nereye** eklenmesi gerektiğini anlatır.

## Katmanlar

```
app/                 Sayfalar ve HTTP uç noktaları (Next.js App Router)
  actions/           Sunucu işlemleri (form gönderimleri) — sadece doğrulama + repo çağrısı
  api/               JSON uç noktaları (düzenleyici, sağlık kontrolü, kılavuz)
  d/[slug]/          Misafirin gördüğü davetiye sayfası (herkese açık); takvim/ → .ics (?olay=basvuru-son)
  panel/             Giriş gerektiren yönetim paneli; panel/[id]?sekme=davetliler|hatirlatmalar|istatistik
    [id]/wa/[gid]    WhatsApp yönlendirmesi; ?h=<hatırlatma id> o hatırlatmanın metnini gönderir
  styles/            themes.css (6 tema + desenli zemin), davetiye.css (sınav davetiyesi), panel.css
components/          Ortak arayüz bileşenleri (TopBar, EventForm, Guide, …)
  davetiye/          SinavInvitation (5 sekmeli sınav davetiyesi), SinavTabs (erişilebilir sekmeler), sinav-view.ts
  panel/             GuestsTab, RemindersTab, StatsTab, PanelTabs, CatChip
lib/
  db.ts              Veritabanı bağlantısı + sürümlü şema geçişleri (MIGRATIONS)
  repo/              VERİ ERİŞİM KATMANI — tüm SQL burada
    users.ts  events.ts  guests.ts
  storage.ts         Dosya saklama (davetiye görseli, arka plan fotoğrafı)
  auth.ts            Oturum ve şifre işlemleri
  guide.ts           Uygulama içi kılavuz içeriği (turlar + ipuçları) — sadece veri
  guest-import.ts    Excel'den yapıştırılan listeyi ayrıştırma (saf fonksiyon)
  util.ts            Etkinlik türleri, telefon/tarih biçimleme, mesaj şablonu, durum etiketleri (statusLabels)
  themes.ts          Tema listesi (CSS'i app/styles/themes.css)
  sinav.ts           Sınav/yarışma verisi (events.extra_json): kategoriler, tarihler, Siyer 2027 şablonu
  reminders.ts       Hatırlatma şablonları ve zamanlaması (saf fonksiyonlar, birim testli)
  catColors.ts       Kategori renkleri
public/editor.html   Canvas tabanlı davetiye düzenleyici (iframe içinde açılır)
tests/               Birim testleri (*.test.ts) + uçtan uca test (e2e.mjs)
```

**Kural:** Sayfalar ve işlemler doğrudan `db()` çağırmaz; yalnızca `lib/repo/*` fonksiyonlarını kullanır.
Böylece veritabanını değiştirmek (ör. PostgreSQL) sadece `lib/db.ts` ve `lib/repo/` dosyalarını etkiler.

## Sık yapılan değişiklikler

| Ne yapmak istiyorum? | Nereye dokunmalıyım? |
|---|---|
| Yeni etkinlik türü (ör. "Bebek mevlidi") | `lib/util.ts` → `EVENT_TYPES`, `components/EventIcon.tsx`, `public/editor.html` → `EVENTS` |
| Veritabanına yeni alan | `lib/db.ts` → `MIGRATIONS` dizisinin **sonuna** yeni bir adım ekleyin (eskileri asla değiştirmeyin), sonra ilgili `lib/repo/*.ts` |
| Kılavuza yeni tur adımı / ipucu | `lib/guide.ts` (sadece veri), hedef öğeye `data-tour="..."` ekleyin |
| Görselleri S3/R2'ye taşımak | Yalnızca `lib/storage.ts` |
| Yeni düzenleyici şablonu | `public/editor.html` → `TEMPLATES` ve `drawFrame` |
| Mesaj (WhatsApp) metnini değiştirmek | `lib/util.ts` → `inviteMessage` |
| Yeni tema | `lib/themes.ts` → `THEMES` + `app/styles/themes.css` içinde `.theme-<id>` bloğu |
| Yeni hatırlatma | `lib/reminders.ts` (`sinavReminders` / `genericReminders`) + `tests/reminders.test.ts` |
| Yeni hazır şablon (`?sablon=`) | `components/EventForm.tsx` → `PRESETS` |

## Sınav / yarışma türü

- Başvuru dış sitede yapılır (`events.external_url`); sınav verisi `events.extra_json` içinde (`lib/sinav.ts` → `SinavExtra`).
- Davetli durumları aynı değerleri kullanır, etiketleri farklıdır: `bekliyor` = "Henüz başvurmadı", `katiliyor` = "Başvurdu", `katilmiyor` = "Katılmayacak". Kategori `guests.category`'de (`k1`, `k2`, …).
- **Kategori id'leri kalıcıdır:** formda her satır gizli `cat_{i}_id` taşır; bir kategori silinince diğerlerinin id'si değişmez, silinen kategorideki davetlilerin kategorisi boşaltılır (`updateEvent` → `guests.pruneCategories`).
- Tür değiştirilince (ör. sınav → düğün → sınav) sınav verisi silinmez; yalnızca sınav türünde kullanılır.

## Veritabanı geçişleri

`lib/db.ts` içindeki `MIGRATIONS` dizisi sırayla ve **bir kez** çalışır; veritabanı hangi sürümde olduğunu
`PRAGMA user_version` ile hatırlar. Uygulama her açılışta eksik adımları otomatik uygular.
`/api/saglik` uç noktası mevcut ve beklenen şema sürümünü döndürür.

## Kalite kontrolleri

```bash
npm run typecheck   # TypeScript
npm test            # birim testleri (yardımcılar, liste ayrıştırma, şema geçişleri)
npm run build       # üretim derlemesi
npm run e2e         # çalışan uygulamaya karşı uçtan uca tarayıcı testi (Playwright)
npm run check       # ilk üçü birden — her değişiklikten sonra çalıştırın
```

## Ölçeklenme yol haritası

1. **Veritabanı:** SQLite tek sunucu için yeterli. Birden çok sunucuya geçerken `lib/db.ts` + `lib/repo/` PostgreSQL'e uyarlanır.
2. **Dosyalar:** `lib/storage.ts` nesne depolamaya (S3/R2/Supabase Storage) taşınır.
3. **Mesajlaşma:** WhatsApp Business Cloud API (isteğe bağlı, ortam değişkenleriyle) `lib/whatsappApi.ts` + `app/actions/whatsapp.ts` (kuyruktan tek öğe gönderir) + `components/panel/AutoSend.tsx` (tarayıcı sırayı yürütür). SMS eklenecekse aynı desen izlenir.
4. **Mobil uygulama:** `app/api/` altındaki JSON uç noktaları genişletilerek aynı veri katmanı kullanılır.
