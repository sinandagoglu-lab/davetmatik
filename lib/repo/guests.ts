import "server-only";
import { db, row, rows, tx, type Guest } from "../db";
import { randomToken } from "../util";
import type { ParsedGuest } from "../guest-import";

export const MAX_PEOPLE = 20;
export type GuestStatus = Guest["status"];
const clampPeople = (n: number) => Math.min(MAX_PEOPLE, Math.max(1, Math.floor(n) || 1));

export const guests = {
  list(eventId: number): Guest[] {
    return rows<Guest>(db().prepare("SELECT * FROM guests WHERE event_id = ? ORDER BY name COLLATE NOCASE").all(eventId));
  },

  inEvent(eventId: number, guestId: number): Guest | undefined {
    return row<Guest>(db().prepare("SELECT * FROM guests WHERE id = ? AND event_id = ?").get(guestId, eventId));
  },

  byToken(token: string, eventId?: number): Guest | undefined {
    return eventId === undefined
      ? row<Guest>(db().prepare("SELECT * FROM guests WHERE token = ?").get(token))
      : row<Guest>(db().prepare("SELECT * FROM guests WHERE token = ? AND event_id = ?").get(token, eventId));
  },

  add(eventId: number, g: ParsedGuest): string {
    const token = randomToken(8);
    db().prepare("INSERT INTO guests (event_id, token, name, phone, max_people, category) VALUES (?, ?, ?, ?, ?, ?)")
      .run(eventId, token, g.name, g.phone, clampPeople(g.maxPeople), g.category ?? null);
    return token;
  },

  addMany(eventId: number, list: ParsedGuest[]): number {
    return tx(() => { for (const g of list) guests.add(eventId, g); return list.length; });
  },

  remove(eventId: number, guestId: number) {
    db().prepare("DELETE FROM guests WHERE id = ? AND event_id = ?").run(guestId, eventId);
  },

  /** Record an answer (from the guest page or entered by the organiser). */
  setAnswer(guestId: number, status: GuestStatus, count: number, note?: string | null) {
    const attending = status === "katiliyor" ? Math.max(1, count) : 0;
    if (note === undefined) {
      db().prepare(`UPDATE guests SET status = ?, attending_count = ?,
          responded_at = CASE WHEN ? = 'bekliyor' THEN NULL ELSE datetime('now') END WHERE id = ?`)
        .run(status, attending, status, guestId);
    } else {
      db().prepare("UPDATE guests SET status = ?, attending_count = ?, note = ?, responded_at = datetime('now') WHERE id = ?")
        .run(status, attending, note, guestId);
    }
  },

  /** Visitor of an open invitation adds themself. Returns their personal token. */
  selfRegister(eventId: number, g: { name: string; phone: string | null; status: GuestStatus; count: number; note: string | null; category?: string | null }): string {
    const token = randomToken(8);
    const attending = g.status === "katiliyor" ? clampPeople(g.count) : 0;
    db().prepare(`INSERT INTO guests (event_id, token, name, phone, max_people, status, attending_count, note, self_registered, responded_at, category)
                  VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, datetime('now'), ?)`)
      .run(eventId, token, g.name, g.phone, Math.max(1, attending), g.status, attending, g.note, g.category ?? null);
    return token;
  },

  /** Exam events: which category the guest belongs to (null = not set). */
  setCategory(guestId: number, category: string | null) {
    db().prepare("UPDATE guests SET category = ? WHERE id = ?").run(category, guestId);
  },

  /** Clear categories that no longer exist in the event (after categories were deleted). */
  pruneCategories(eventId: number, validIds: string[]) {
    const ph = validIds.map(() => "?").join(",");
    db().prepare(`UPDATE guests SET category = NULL WHERE event_id = ? AND category IS NOT NULL${validIds.length ? ` AND category NOT IN (${ph})` : ""}`)
      .run(eventId, ...validIds);
  },

  markViewed(guestId: number) {
    db().prepare("UPDATE guests SET viewed_at = datetime('now') WHERE id = ? AND viewed_at IS NULL").run(guestId);
  },

  /** Automatic sending (WhatsApp Business API) succeeded: sent + message id, error cleared. */
  markApiSent(guestId: number, msgId: string) {
    db().prepare("UPDATE guests SET sent_at = datetime('now'), wa_msg_id = ?, wa_error = NULL WHERE id = ?").run(msgId, guestId);
  },

  markApiError(guestId: number, error: string) {
    db().prepare("UPDATE guests SET wa_error = ? WHERE id = ?").run(error.slice(0, 500), guestId);
  },

  markSent(guestId: number) {
    db().prepare("UPDATE guests SET sent_at = datetime('now') WHERE id = ?").run(guestId);
  },
};
