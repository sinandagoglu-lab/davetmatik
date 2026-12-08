/**
 * Reminder templates for the "Hatırlatmalar" tab of the event panel.
 * Pure functions (no DB, no server APIs) — unit tested in tests/reminders.test.ts.
 *
 * Davetmatik does NOT send these automatically (that needs the WhatsApp Business API).
 * The organiser sees when each reminder should go out, who it is for, and sends it with one
 * click per guest (wa.me link via /panel/[id]/wa/[gid]?h=<reminder id>) or copies the text
 * into a WhatsApp group.
 */
import type { EventRow, Guest } from "./db";
import { parseSinav, milestone, type SinavExtra } from "./sinav";
import { eventNames, formatDate, mapsUrl } from "./util";

export type GuestStatus = Guest["status"];
export type ReminderGuest = Pick<Guest, "name" | "status" | "category"> & Partial<Pick<Guest, "sent_at" | "responded_at">>;

export type ReminderTiming =
  /** A fixed calendar day (YYYY-MM-DD), optionally with a suggested time */
  | { kind: "date"; date: string; time?: string }
  /** Sent per guest right after something happens (e.g. after they applied) */
  | { kind: "after-answer" }
  /** Any time (e.g. the event has no date yet) */
  | { kind: "anytime" };

export type ReminderState = "gecti" | "bugun" | "yakinda" | "surekli";

export type Reminder = {
  id: string;
  title: string;
  /** Short explanation of why / when, shown under the title */
  why: string;
  timing: ReminderTiming;
  /** Days from `today` to the send date (negative = past); null when not date based */
  days: number | null;
  state: ReminderState;
  audience: { statuses: GuestStatus[]; category?: string };
  /** Text depends on the guest's category (group copy offered per category) */
  perCategory?: boolean;
  /** Turkish WhatsApp text. `guestName` empty → group message ("Merhaba,"). */
  message: (guestName: string, link: string, guest?: ReminderGuest) => string;
};

// ---------- date helpers (calendar days, timezone independent) ----------
const pad = (n: number) => String(n).padStart(2, "0");
export function isoDay(d: Date) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
function dayNum(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  return Date.UTC(y, m - 1, d) / 864e5;
}
export function addDays(iso: string, n: number) {
  const t = new Date((dayNum(iso) + n) * 864e5);
  return `${t.getUTCFullYear()}-${pad(t.getUTCMonth() + 1)}-${pad(t.getUTCDate())}`;
}
export function diffDays(from: string, to: string) {
  return Math.round(dayNum(to) - dayNum(from));
}
const validDay = (s: string | null | undefined): s is string => !!s && /^\d{4}-\d{2}-\d{2}$/.test(s);

/** "N gün sonra" / "Bugün gönderilmeli" / "Geçti" style label for a reminder. */
export function stateLabel(r: Pick<Reminder, "state" | "days">) {
  if (r.state === "surekli") return "Sürekli";
  if (r.state === "bugun") return "Bugün gönderilmeli";
  if (r.state === "gecti") return r.days === -1 ? "Dün geçti" : `${-(r.days ?? 0)} gün önce geçti`;
  return r.days === 1 ? "Yarın" : `${r.days} gün sonra`;
}

/** Does this guest belong to the reminder's audience? */
export function matches(r: Pick<Reminder, "audience">, g: Pick<Guest, "status" | "category">) {
  return r.audience.statuses.includes(g.status) && (!r.audience.category || g.category === r.audience.category);
}

/**
 * Heuristic "already sent" check without a per-reminder log: the guest's last WhatsApp
 * message (sent_at, UTC "YYYY-MM-DD HH:MM:SS") was sent at most 2 days before the
 * suggested date, or — for after-answer reminders — after they answered.
 */
export function sentFor(r: Pick<Reminder, "timing">, g: Partial<Pick<Guest, "sent_at" | "responded_at">>) {
  if (!g.sent_at) return false;
  const sent = g.sent_at.slice(0, 10);
  if (r.timing.kind === "date") return sent >= addDays(r.timing.date, -2);
  if (r.timing.kind === "after-answer") return !!g.responded_at && g.sent_at >= g.responded_at;
  return false;
}

const hello = (name: string) => (name ? `Sayın ${name},` : "Merhaba,");
/** Join lines, dropping empty ones that would create double blank lines. */
const lines = (...l: (string | false | null | undefined)[]) =>
  l.filter((x): x is string => x !== false && x != null)
    .filter((x, i, a) => x !== "" || (i > 0 && a[i - 1] !== ""))
    .join("\n").trim();
const longDay = (d: string) => formatDate(d, true);
const shortDay = (d: string) => formatDate(d, false);

function make(today: string, base: Omit<Reminder, "days" | "state">): Reminder {
  if (base.timing.kind !== "date") return { ...base, days: null, state: "surekli" };
  const days = diffDays(today, base.timing.date);
  return { ...base, days, state: days < 0 ? "gecti" : days === 0 ? "bugun" : "yakinda" };
}

// ---------- exam / competition events ----------
function sinavReminders(e: EventRow, x: SinavExtra, today: string): Reminder[] {
  const title = eventNames(e);
  const out: Reminder[] = [];
  const son = milestone(x, "basvuru-son");
  const yer = milestone(x, "yer-ilan");
  const sinav = milestone(x, "sinav");
  const sonuc = milestone(x, "sonuc");
  const reg = e.external_url ? `Başvuru: ${e.external_url}` : null;
  const pending: GuestStatus[] = ["bekliyor"];
  const applied: GuestStatus[] = ["katiliyor"];

  if (son && validDay(son.date)) {
    out.push(make(today, {
      id: "basvuru-1hafta", title: "Son başvuruya 1 hafta kala",
      why: "Henüz başvurmayanlara: son tarihten bir hafta önce.",
      timing: { kind: "date", date: addDays(son.date, -7), time: "19:00" },
      audience: { statuses: pending },
      message: (n, link) => lines(hello(n), "",
        `${title} için son başvuruya 1 hafta kaldı. ⏳`,
        `Son başvuru: ${longDay(son.date)}.`, "",
        "Başvuru birkaç dakika sürüyor; kimlik numarası ve telefon yeterli.",
        reg, "", "Davetiye ve tüm bilgiler:", link),
    }));
    out.push(make(today, {
      id: "basvuru-yarin", title: "Yarın son başvuru günü",
      why: "Henüz başvurmayanlara: son günden bir gün önce.",
      timing: { kind: "date", date: addDays(son.date, -1), time: "19:00" },
      audience: { statuses: pending },
      message: (n, link) => lines(hello(n), "",
        `Yarın (${shortDay(son.date)}) ${title} için son başvuru günü! ⚠️`,
        "Başvurunuzu henüz yapmadıysanız bu akşam ya da yarın yapmayı unutmayın.",
        reg, "", "Davetiye ve başvuru bilgileri:", link),
    }));
  }

  const books = x.categories.filter((c) => c.book);
  if (books.length) {
    const bookLines = (cat: string | null | undefined) => {
      const c = books.find((k) => k.id === cat);
      return c
        ? [`${c.title} soruları şu kitaptan: 📖 ${c.book}`, c.format ? `Sınav: ${c.format}.` : null]
        : ["Kategorinize göre okunacak kitap:", ...books.map((k) => `📖 ${k.title} (${k.who}): ${k.book}`)];
    };
    out.push(make(today, {
      id: "kitap", title: "Başvurana kitap hatırlatması",
      why: "Başvurduğu işaretlenen herkese, hemen ardından: kategorisinin kitabı.",
      timing: { kind: "after-answer" },
      audience: { statuses: applied },
      perCategory: true,
      message: (n, link, g) => lines(hello(n), "",
        `${title} başvurunuz için tebrikler! 🎉`,
        ...bookLines(g?.category),
        "Şimdiden okumaya başlayın; her gün birkaç sayfa yeterli.", "",
        "Tarihler ve ayrıntılar:", link),
    }));
  }

  if (yer && validDay(yer.date)) {
    out.push(make(today, {
      id: "sinav-yeri", title: "Sınav yerleri açıklandı",
      why: "Başvuranlara: sınav yerlerinin bildirildiği gün.",
      timing: { kind: "date", date: yer.date, time: "18:00" },
      audience: { statuses: applied },
      message: (n, link) => lines(hello(n), "",
        `${title} sınav yeriniz açıklandı. 📍`,
        "Başvuru sorgulama sayfasından sınava gireceğiniz okulu ve salonu kontrol edin.",
        e.external_url ? `Resmî site: ${e.external_url}` : null, "",
        "Davetiye ve bilgiler:", link),
    }));
  }

  if (sinav && validDay(sinav.date)) {
    const time = sinav.time ?? e.time;
    out.push(make(today, {
      id: "sinav-yarin", title: "Yarın sınav: hazırlık listesi",
      why: "Başvuranlara: sınavdan önceki akşam.",
      timing: { kind: "date", date: addDays(sinav.date, -1), time: "20:00" },
      audience: { statuses: applied },
      message: (n, link) => lines(hello(n), "",
        `Yarın ${title} sınavı var! 🍀`,
        `🗓️ ${longDay(sinav.date)}${time ? `, saat ${time}` : ""}`, "",
        "Yanınızda olsun / unutmayın:",
        ...(x.examDay.length ? x.examDay : ["Fotoğraflı kimlik", "Kurşun kalem ve silgi"]).map((s) => `• ${s}`), "",
        "Sınav yerinize erken gidin. Başarılar dileriz!", link),
    }));
    out.push(make(today, {
      id: "cevap-anahtari", title: "Cevap anahtarı yayımlandı",
      why: "Başvuranlara: sınav günü akşamı.",
      timing: { kind: "date", date: sinav.date, time: "23:00" },
      audience: { statuses: applied },
      message: (n, link) => lines(hello(n), "",
        `${title} cevap anahtarı yayımlandı. 📝`,
        "Cevaplarınızı resmî sitedeki cevap anahtarıyla karşılaştırabilirsiniz.",
        e.external_url ? `Resmî site: ${e.external_url}` : null,
        sonuc && validDay(sonuc.date) ? `Kesin sonuçlar: ${shortDay(sonuc.date)}${sonuc.time ? `, ${sonuc.time}` : ""}.` : null, "",
        "Katılımınız için teşekkürler!", link),
    }));
  }

  if (sonuc && validDay(sonuc.date)) {
    out.push(make(today, {
      id: "sonuclar", title: "Sonuçlar açıklandı",
      why: "Başvuranlara: kesin sonuçların açıklandığı gün.",
      timing: { kind: "date", date: sonuc.date, time: sonuc.time ?? "20:00" },
      audience: { statuses: applied },
      message: (n, link) => lines(hello(n), "",
        `${title} kesin sonuçları açıklandı. 🏆`,
        "Sonucunuzu resmî sitedeki başvuru sorgulama sayfasından öğrenebilirsiniz.",
        e.external_url ? `Resmî site: ${e.external_url}` : null, "", link),
    }));
  }
  return out;
}

// ---------- all other event types ----------
function genericReminders(e: EventRow, today: string): Reminder[] {
  const title = eventNames(e);
  const out: Reminder[] = [];
  const hasDate = validDay(e.date);
  const at = hasDate ? `${longDay(e.date!)}${e.time ? `, saat ${e.time}` : ""}` : "";
  const maps = mapsUrl(e);

  // Ask the ones who have not answered: 3 days before the RSVP deadline, else 2 weeks before.
  const askDay = validDay(e.rsvp_deadline) ? addDays(e.rsvp_deadline, -3) : hasDate ? addDays(e.date!, -14) : null;
  out.push(make(today, {
    id: "cevap-yok", title: "Cevap vermeyenlere hatırlatma",
    why: validDay(e.rsvp_deadline) ? "Son cevap tarihinden 3 gün önce, henüz cevap vermeyenlere." : "Etkinlikten 2 hafta önce, henüz cevap vermeyenlere.",
    timing: askDay ? { kind: "date", date: askDay, time: "19:00" } : { kind: "anytime" },
    audience: { statuses: ["bekliyor"] },
    message: (n, link) => lines(hello(n), "",
      `${title} davetimize henüz cevap vermediniz.`,
      at ? `🗓️ ${at}` : null,
      validDay(e.rsvp_deadline) ? `Katılım durumunuzu ${shortDay(e.rsvp_deadline!)} tarihine kadar bildirirseniz seviniriz.` : "Katılım durumunuzu bildirirseniz seviniriz.",
      "", "Tek dokunuşla cevap verebilirsiniz:", link),
  }));

  if (hasDate) {
    out.push(make(today, {
      id: "1-hafta", title: "1 hafta kala",
      why: "Katılacağını bildirenlere, etkinlikten bir hafta önce.",
      timing: { kind: "date", date: addDays(e.date!, -7), time: "19:00" },
      audience: { statuses: ["katiliyor"] },
      message: (n, link) => lines(hello(n), "",
        `${title} için 1 hafta kaldı! 💌`,
        `🗓️ ${at}`, e.place ? `📍 ${e.place}` : null, "",
        "Sizi aramızda görmeyi dört gözle bekliyoruz.", link),
    }));
    out.push(make(today, {
      id: "yarin", title: "Yarın görüşmek üzere",
      why: "Katılacağını bildirenlere, etkinlikten bir gün önce: saat, yer ve yol tarifi.",
      timing: { kind: "date", date: addDays(e.date!, -1), time: "18:00" },
      audience: { statuses: ["katiliyor"] },
      message: (n, link) => lines(hello(n), "",
        `Yarın görüşmek üzere! ${title} 🎉`,
        `🗓️ ${at}`, e.place ? `📍 ${e.place}${e.address ? ` — ${e.address}` : ""}` : null,
        maps ? `Yol tarifi: ${maps}` : null, "",
        "Davetiyeniz:", link),
    }));
  }
  return out;
}

/** Ordered reminder templates for an event, as of `today`. */
export function remindersFor(e: EventRow, today: Date = new Date()): Reminder[] {
  const t = isoDay(today);
  return e.type === "sinav" ? sinavReminders(e, parseSinav(e.extra_json), t) : genericReminders(e, t);
}

/** The first reminder that is due today or later (the one to look at next). */
export function nextReminder(list: Reminder[]) {
  return list.find((r) => r.state === "bugun") ?? list.find((r) => r.state === "yakinda") ?? null;
}
