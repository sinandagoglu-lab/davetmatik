/**
 * In-app guide content: page tours (spotlight cards) and contextual tips.
 * Plain data so new steps can be added without touching any component.
 * `target` is a CSS selector, usually [data-tour="..."]; leave it out for a centred card.
 */
export type TourStep = { target?: string; title: string; body: string };

export const TOURS = {
  "tur:panel": [
    { title: "Davetmatik'e hoş geldin! 👋", body: "Sana kısa bir tur atalım. 4 adımda davetiyeni hazırlayıp gönderecek, kimin geleceğini anlık göreceksin. İstediğin an \"Atla\" diyebilirsin." },
    { target: '[data-tour="new-event"]', title: "1. Etkinliğini oluştur", body: "Her şey buradan başlar. Düğün, nişan, kına, sünnet, mevlit ya da kurumsal: etkinlik türünü seç, tarih ve mekânı gir." },
    { target: '[data-tour="stats"]', title: "Tüm etkinliklerin özeti", body: "Kaç davetlin var, kaç kişi geliyor, kaç cevap bekleniyor? Burada tüm etkinliklerinin toplamını görürsün." },
    { target: '[data-tour="help"]', title: "Kılavuz hep yanında", body: "Takıldığında buradaki Yardım menüsünden bu turu yeniden başlatabilir ya da kullanım kılavuzunu açabilirsin." },
  ],
  "tur:yeni": [
    { target: '[data-tour="type"]', title: "Etkinlik türünü seç", body: "Seçtiğin türe göre davetiye başlığı ve davet mesajı otomatik hazırlanır. Sonra istediğin gibi değiştirebilirsin." },
    { target: '[data-tour="info"]', title: "Davetiye bilgileri", body: "İsimler, tarih, saat ve mekân davetiyede görünür. Adres yazarsan misafirler tek dokunuşla yol tarifi alır." },
    { target: '[data-tour="rsvp"]', title: "Katılım bildirimi (LCV)", body: "Son cevap tarihi koyabilirsin. \"Açık LCV\" açıksa listede olmayanlar da genel linkten katılım bildirebilir; WhatsApp grupları için ideal." },
    { target: '[data-tour="submit"]', title: "Sırada tasarım var", body: "Kaydettiğinde davetiye düzenleyicisi açılır. Fotoğrafını ekleyip yazıları istediğin yere kaydırabilirsin." },
  ],
  "tur:etkinlik": [
    { target: '[data-tour="tabs"]', title: "Sekmeler", body: "Davetliler, Hatırlatmalar ve İstatistik ayrı sekmelerde. Hatırlatmalar sekmesi hangi gün kime hangi mesajı göndereceğini hazır metinle gösterir." },
    { target: '[data-tour="steps"]', title: "Yol haritan", body: "Bu kartlar sana sıradaki işi gösterir. Biten adım yeşil tik alır; karta tıklayınca o işi yapacağın yere gidersin." },
    { target: '[data-tour="stats"]', title: "Canlı katılım durumu", body: "Misafirler cevap verdikçe bu sayılar anında güncellenir: gelen kişi sayısı, gelmeyenler ve cevap bekleyenler." },
    { target: '[data-tour="add"]', title: "Davetlilerini ekle", body: "Tek tek ekleyebilir ya da Excel'deki listeni kopyalayıp \"Toplu ekle\" alanına yapıştırabilirsin. Sıra: Ad, telefon, kişi sayısı." },
    { target: '[data-tour="share"]', title: "Genel paylaşım", body: "Bu link herkese aynı davetiyeyi gösterir. WhatsApp grubunda veya Instagram'da paylaşmak için kullan." },
    { target: '[data-tour="guests"]', title: "Kişiye özel gönderim", body: "Her davetlinin yanındaki yeşil \"Gönder\" düğmesi WhatsApp'ı hazır mesajla açar. Misafir kendi adıyla karşılanır; açtığında ve cevap verdiğinde burada görürsün." },
  ],
} satisfies Record<string, TourStep[]>;

export const TIPS = {
  "ipucu:telefon": "Misafir cevabını telefonla mı verdi? Davetli satırındaki durum kutusundan \"Katılıyor\" ve kişi sayısını seçmen yeterli.",
  "ipucu:excel": "Etkinlik bitince \"Excel\" düğmesiyle tüm listeyi indirip salon veya catering firmasıyla paylaşabilirsin.",
  "ipucu:firma": "Firma hesabında her etkinliğe müşteri adı ve telefonu ekleyebilir, arama kutusuyla müşterilerini hızlıca bulabilirsin.",
} as const;

export const GUIDE_KEYS: string[] = [...Object.keys(TOURS), ...Object.keys(TIPS), "tur:editor"];
export type TourId = keyof typeof TOURS;
export type TipId = keyof typeof TIPS;
