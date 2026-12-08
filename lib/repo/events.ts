import "server-only";
import { db, row, rows, type EventRow } from "../db";

export type EventInput = {
  type: string; name1: string; name2: string | null; date: string | null; time: string | null;
  place: string | null; address: string | null; message: string | null; family: string | null;
  client_name: string | null; client_phone: string | null; open_rsvp: number; rsvp_deadline: string | null;
  theme: string; external_url: string | null; extra_json: string | null;
};
export type EventWithStats = EventRow & { total: number; yes: number; no: number; people: number };

export const events = {
  owned(userId: number, id: number): EventRow | undefined {
    return row<EventRow>(db().prepare("SELECT * FROM events WHERE id = ? AND user_id = ?").get(id, userId));
  },

  bySlug(slug: string): EventRow | undefined {
    return row<EventRow>(db().prepare("SELECT * FROM events WHERE slug = ?").get(slug));
  },

  byId(id: number): EventRow | undefined {
    return row<EventRow>(db().prepare("SELECT * FROM events WHERE id = ?").get(id));
  },

  listWithStats(userId: number): EventWithStats[] {
    return rows<EventWithStats>(db().prepare(`
      SELECT e.*,
        COUNT(g.id) total,
        COALESCE(SUM(g.status = 'katiliyor'), 0) yes,
        COALESCE(SUM(g.status = 'katilmiyor'), 0) no,
        COALESCE(SUM(CASE WHEN g.status = 'katiliyor' THEN g.attending_count END), 0) people
      FROM events e LEFT JOIN guests g ON g.event_id = e.id
      WHERE e.user_id = ? GROUP BY e.id
      ORDER BY COALESCE(e.date, '9999') ASC, e.id DESC`).all(userId));
  },

  create(userId: number, slug: string, f: EventInput): number {
    const r = db().prepare(`
      INSERT INTO events (user_id, slug, type, name1, name2, date, time, place, address, message, family,
                          client_name, client_phone, open_rsvp, rsvp_deadline, theme, external_url, extra_json)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(
      userId, slug, f.type, f.name1, f.name2, f.date, f.time, f.place, f.address, f.message, f.family,
      f.client_name, f.client_phone, f.open_rsvp, f.rsvp_deadline, f.theme, f.external_url, f.extra_json);
    return Number(r.lastInsertRowid);
  },

  update(id: number, f: EventInput) {
    db().prepare(`
      UPDATE events SET type=?, name1=?, name2=?, date=?, time=?, place=?, address=?, message=?, family=?,
        client_name=?, client_phone=?, open_rsvp=?, rsvp_deadline=?, theme=?, external_url=?, extra_json=? WHERE id=?`).run(
      f.type, f.name1, f.name2, f.date, f.time, f.place, f.address, f.message, f.family,
      f.client_name, f.client_phone, f.open_rsvp, f.rsvp_deadline, f.theme, f.external_url, f.extra_json, id);
  },

  /** Save editor output: layout JSON, photo flag and the texts edited in the editor. */
  saveDesign(id: number, d: {
    designJson: string; hasPhoto: number; type: string; name1: string; name2: string | null;
    date: string | null; time: string | null; place: string | null; message: string | null; family: string | null;
  }) {
    db().prepare(`UPDATE events SET design_json = ?, has_image = 1, has_photo = ?, type = ?, name1 = ?, name2 = ?,
        date = ?, time = ?, place = ?, message = ?, family = ? WHERE id = ?`).run(
      d.designJson, d.hasPhoto, d.type, d.name1, d.name2, d.date, d.time, d.place, d.message, d.family, id);
  },

  /** Replace only the type-specific JSON (e.g. after saving uploaded category posters). */
  setExtra(id: number, extraJson: string | null) {
    db().prepare("UPDATE events SET extra_json = ? WHERE id = ?").run(extraJson, id);
  },

  remove(id: number) {
    db().prepare("DELETE FROM events WHERE id = ?").run(id);
  },
};
