import crypto from "node:crypto";
import type { EventRow } from "./db";
import { milestone, parseSinav } from "./sinav";

export const EVENT_TYPES: Record<string, { label: string; title: string; two: boolean; msg: string }> = {
  dugun:  { label: "Düğün", title: "Düğünümüze Davetlisiniz", two: true, msg: "Hayatımızın en mutlu gününde sizleri de aramızda görmekten mutluluk duyarız." },
  nisan:  { label: "Nişan", title: "Nişanımıza Davetlisiniz", two: true, msg: "Bir ömür sürecek yolculuğumuzun ilk adımında yanımızda olmanızı dileriz." },
  soz:    { label: "Söz", title: "Söz Merasimimize Davetlisiniz", two: true, msg: "Bu güzel günümüzde sizleri de aramızda görmek isteriz." },
  kina:   { label: "Kına", title: "Kına Gecemize Davetlisiniz", two: false, msg: "Gelinimizin kına gecesinde bu güzel geleneği birlikte yaşatalım." },
  sunnet: { label: "Sünnet", title: "Sünnet Düğünümüze Davetlisiniz", two: false, msg: "Oğlumuzun bu mutlu gününde sizleri de aramızda görmek isteriz." },
  dogum:  { label: "Doğum günü", title: "Doğum Günü Partisine Davetlisiniz", two: false, msg: "Pasta, oyunlar ve sürprizler seni bekliyor!" },
  mevlit: { label: "Mevlit", title: "Mevlidimize Davetlisiniz", two: false, msg: "Okutacağımız mevlide teşriflerinizi rica ederiz." },
  kurum:  { label: "Kurumsal", title: "Etkinliğimize Davetlisiniz", two: false, msg: "Etkinliğimizde sizi de aramızda görmekten onur duyarız." },
  sinav:  { label: "Sınav / Yarışma", title: "Yarışmaya Davetlisiniz", two: false, msg: "Bu güzel yarışmaya sizi de bekliyoruz. Başvurunuzu son tarihten önce yapmayı unutmayın." },
};

/** Event types whose registration happens on an outside site (events.external_url). */
export const EXTERNAL_REG_TYPES = new Set(["sinav"]);

/** Human labels for guest statuses; exam events track applications instead of attendance. */
export function statusLabels(type: string): Record<"bekliyor" | "katiliyor" | "katilmiyor", string> {
  return type === "sinav"
    ? { bekliyor: "Henüz başvurmadı", katiliyor: "Başvurdu", katilmiyor: "Katılmayacak" }
    : { bekliyor: "Cevap bekleniyor", katiliyor: "Katılıyor", katilmiyor: "Katılmıyor" };
}

export function eventTitle(e: Pick<EventRow, "type">) {
  return EVENT_TYPES[e.type]?.title ?? "Davetlisiniz";
}

export function eventNames(e: Pick<EventRow, "type" | "name1" | "name2">) {
  return EVENT_TYPES[e.type]?.two && e.name2 ? `${e.name1} & ${e.name2}` : e.name1;
}

const TR: Record<string, string> = { ç: "c", ğ: "g", ı: "i", ö: "o", ş: "s", ü: "u", â: "a", î: "i", û: "u" };

export function slugify(s: string) {
  return s.toLocaleLowerCase("tr-TR").replace(/[çğıöşüâîû]/g, (c) => TR[c] ?? c)
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40) || "davet";
}

export function randomToken(bytes = 6) {
  return crypto.randomBytes(bytes).toString("base64url");
}

/** Normalise a Turkish mobile number to international digits (e.g. 905321234567). */
export function normalizePhone(p: string | null | undefined): string | null {
  if (!p) return null;
  let d = p.replace(/\D/g, "");
  if (!d) return null;
  if (d.startsWith("00")) d = d.slice(2);
  if (d.length === 11 && d.startsWith("0")) d = "90" + d.slice(1);
  if (d.length === 10 && d.startsWith("5")) d = "90" + d;
  return d;
}

export function formatPhone(p: string | null) {
  if (!p) return "";
  const m = p.match(/^90(\d{3})(\d{3})(\d{2})(\d{2})$/);
  return m ? `0${m[1]} ${m[2]} ${m[3]} ${m[4]}` : "+" + p;
}

export function formatDate(d: string | null, withWeekday = true) {
  if (!d) return "";
  const dt = new Date(d + "T12:00:00");
  if (isNaN(dt.getTime())) return d;
  return dt.toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric", ...(withWeekday ? { weekday: "long" } : {}) });
}

export function daysUntil(d: string | null) {
  if (!d) return null;
  const t = new Date(d + "T00:00:00").getTime();
  const now = new Date(); now.setHours(0, 0, 0, 0);
  return Math.round((t - now.getTime()) / 864e5);
}

export function mapsUrl(e: Pick<EventRow, "place" | "address">) {
  const q = [e.place, e.address].filter(Boolean).join(", ");
  return q ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}` : null;
}

export function inviteMessage(e: EventRow, guestName: string, link: string) {
  const when = [formatDate(e.date, false), e.time ? `saat ${e.time}` : ""].filter(Boolean).join(" ");
  const tidy = (l: string, i: number, a: string[]) => l !== "" || a[i - 1] !== "";
  if (e.type === "sinav") {
    const x = parseSinav(e.extra_json);
    const son = milestone(x, "basvuru-son");
    return [
      `Sayın ${guestName},`, "",
      eventNames(e),
      `${x.organizer ? `${x.organizer} tarafından düzenlenen bu yarışmaya` : "Bu yarışmaya"} davetlisiniz. 🏆`,
      when ? `Sınav: ${when}` : "",
      son ? `Son başvuru: ${formatDate(son.date, false)}` : "", "",
      `Davetiye ve başvuru bilgileri:`,
      link,
    ].filter(tidy).join("\n");
  }
  return [
    `Sayın ${guestName},`, "",
    `${eventNames(e)}`,
    `${eventTitle(e)} 💌`,
    when, e.place ?? "", "",
    `Davetiyeniz ve katılım bildirimi (LCV) için:`,
    link,
  ].filter(tidy).join("\n");
}
