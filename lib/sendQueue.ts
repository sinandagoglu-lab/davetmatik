/**
 * Sıralı toplu gönderim ("Bu listeye sırayla gönder").
 *
 * WhatsApp does not allow an ordinary account to be driven by software, so Davetmatik never
 * sends on its own: it prepares an ordered queue and the organiser taps "Gönder" once per
 * number (WhatsApp opens with the text ready; coming back moves to the next one).
 * When the WhatsApp Business Cloud API is configured (lib/whatsappApi.ts) the same queue can
 * also be sent automatically, one item per request (app/actions/whatsapp.ts).
 *
 * Pure functions — unit tested in tests/sendQueue.test.ts.
 */
import type { EventRow, Guest } from "./db";
import { inviteMessage, normalizePhone } from "./util";
import { matches, sentFor, type Reminder } from "./reminders";
import { categoryTitle, parseSinav } from "./sinav";

export type QueueGuest = Pick<Guest,
  "id" | "name" | "phone" | "status" | "category" | "sent_at" | "viewed_at" | "responded_at" | "self_registered" | "token">;

export type SkipReason = "telefon-yok" | "gecersiz-numara" | "zaten-gonderildi" | "hedef-disi";
export const SKIP_LABEL: Record<SkipReason, string> = {
  "telefon-yok": "Telefon numarası yok",
  "gecersiz-numara": "Numara geçersiz",
  "zaten-gonderildi": "Bu mesaj zaten gönderildi",
  "hedef-disi": "Bu mesajın hedefinde değil",
};

export type QueueItem = {
  /** Normalised international number, e.g. 905321234567 */
  phone: string;
  /** Guests sharing this number (e.g. a parent with two children) — they get ONE message */
  guests: QueueGuest[];
  /** Why it is at this position in the order */
  reason: string;
  rank: number;
};

export type QueueResult = { items: QueueItem[]; skipped: { guest: QueueGuest; reason: SkipReason }[] };

export type QueueOptions = {
  /** Reminder being sent; omitted = the invitation itself */
  reminder?: Pick<Reminder, "timing" | "audience">;
  /** Also include people who already got this message */
  resend?: boolean;
  /** Category ids in display order (sorts groups together) */
  categoryOrder?: string[];
};

/** A Turkish mobile or any plausible international number after normalisation. */
export function validPhone(p: string | null): p is string {
  if (!p) return false;
  if (p.startsWith("90")) return /^905\d{9}$/.test(p);
  return /^\d{10,15}$/.test(p);
}

/**
 * Lower rank = earlier. Order of importance:
 *  0  never contacted
 *  1  message sent but invitation not opened yet
 *  2  opened but no answer yet
 *  3  answered (only reached by reminders that target them, or a resend)
 */
function rankOf(g: QueueGuest) {
  if (!g.sent_at) return { rank: 0, reason: "Henüz hiç mesaj gitmedi" };
  if (!g.viewed_at) return { rank: 1, reason: "Mesaj gitti, davetiyeyi açmadı" };
  if (!g.responded_at) return { rank: 2, reason: "Davetiyeyi açtı, cevap vermedi" };
  return { rank: 3, reason: "Cevap verdi" };
}

export function buildQueue(list: QueueGuest[], opts: QueueOptions = {}): QueueResult {
  const skipped: QueueResult["skipped"] = [];
  const byPhone = new Map<string, QueueGuest[]>();
  for (const g of list) {
    if (opts.reminder && !matches(opts.reminder, g)) { skipped.push({ guest: g, reason: "hedef-disi" }); continue; }
    if (!g.phone) { skipped.push({ guest: g, reason: "telefon-yok" }); continue; }
    const phone = normalizePhone(g.phone);
    if (!validPhone(phone)) { skipped.push({ guest: g, reason: "gecersiz-numara" }); continue; }
    const already = opts.reminder ? sentFor(opts.reminder, g) : !!g.sent_at;
    if (already && !opts.resend) { skipped.push({ guest: g, reason: "zaten-gonderildi" }); continue; }
    byPhone.set(phone, [...(byPhone.get(phone) ?? []), g]);
  }
  const catPos = (id: string | null) => {
    const i = opts.categoryOrder?.indexOf(id ?? "") ?? -1;
    return i < 0 ? 999 : i;
  };
  const items: QueueItem[] = [...byPhone].map(([phone, gs]) => {
    const sorted = [...gs].sort((a, b) => catPos(a.category) - catPos(b.category) || a.name.localeCompare(b.name, "tr"));
    const best = sorted.map(rankOf).sort((a, b) => a.rank - b.rank)[0];
    return { phone, guests: sorted, rank: best.rank, reason: gs.length > 1 ? `${best.reason} · aynı numarada ${gs.length} kişi` : best.reason };
  });
  items.sort((a, b) =>
    a.rank - b.rank
    || catPos(a.guests[0].category) - catPos(b.guests[0].category)
    || a.guests[0].name.localeCompare(b.guests[0].name, "tr"));
  return { items, skipped };
}

/** One WhatsApp text for everyone sharing a number: the first guest's message + the others' personal links. */
export function composeMessage(
  e: EventRow, gs: QueueGuest[], linkFor: (g: QueueGuest) => string,
  reminder?: Pick<Reminder, "message">,
): string {
  const [first, ...rest] = gs;
  const text = reminder ? reminder.message(first.name, linkFor(first), first) : inviteMessage(e, first.name, linkFor(first));
  if (!rest.length) return text;
  const x = e.type === "sinav" ? parseSinav(e.extra_json) : null;
  const tag = (g: QueueGuest) => (x ? categoryTitle(x, g.category) : null);
  return [
    text, "",
    "Aynı numaradaki diğer davetlilerimiz için kişisel linkler:",
    ...rest.map((g) => `• ${g.name}${tag(g) ? ` (${tag(g)})` : ""}: ${linkFor(g)}`),
  ].join("\n");
}

/**
 * Body parameters for the WhatsApp Business API template (lib/whatsappApi.ts):
 * {{1}} = name(s) of everyone sharing the number, {{2}} = their personal link(s).
 */
export function templateParams(gs: Pick<QueueGuest, "name" | "token">[], linkFor: (g: Pick<QueueGuest, "token">) => string): [string, string] {
  const names = gs.map((g) => g.name).join(", ");
  const links = gs.length === 1 ? linkFor(gs[0]) : gs.map((g) => `${g.name}: ${linkFor(g)}`).join(" · ");
  return [names, links];
}
