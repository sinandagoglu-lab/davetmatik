import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";

export const DATA_DIR = process.env.DAVETMATIK_DATA_DIR || path.join(process.cwd(), "data");
export const UPLOAD_DIR = path.join(DATA_DIR, "uploads");

const g = globalThis as unknown as { __dmDb?: DatabaseSync };

/**
 * Versioned schema migrations. Each entry runs exactly once, in order, and the
 * database remembers how far it got (PRAGMA user_version). To change the schema,
 * APPEND a new migration — never edit one that has already shipped.
 */
export const MIGRATIONS: string[] = [
  // 1 — initial schema
  `
    CREATE TABLE IF NOT EXISTS users (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      email         TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      name          TEXT NOT NULL,
      account_type  TEXT NOT NULL CHECK (account_type IN ('bireysel','firma')),
      company_name  TEXT,
      phone         TEXT,
      created_at    TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token      TEXT PRIMARY KEY,
      user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      expires_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS events (
      id           INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id      INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      slug         TEXT NOT NULL UNIQUE,
      type         TEXT NOT NULL,
      name1        TEXT NOT NULL,
      name2        TEXT,
      date         TEXT,
      time         TEXT,
      place        TEXT,
      address      TEXT,
      message      TEXT,
      family       TEXT,
      client_name  TEXT,
      client_phone TEXT,
      open_rsvp    INTEGER NOT NULL DEFAULT 0,
      rsvp_deadline TEXT,
      design_json  TEXT,
      has_image    INTEGER NOT NULL DEFAULT 0,
      has_photo    INTEGER NOT NULL DEFAULT 0,
      created_at   TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS guests (
      id              INTEGER PRIMARY KEY AUTOINCREMENT,
      event_id        INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
      token           TEXT NOT NULL UNIQUE,
      name            TEXT NOT NULL,
      phone           TEXT,
      max_people      INTEGER NOT NULL DEFAULT 1,
      status          TEXT NOT NULL DEFAULT 'bekliyor' CHECK (status IN ('bekliyor','katiliyor','katilmiyor')),
      attending_count INTEGER NOT NULL DEFAULT 0,
      note            TEXT,
      self_registered INTEGER NOT NULL DEFAULT 0,
      viewed_at       TEXT,
      sent_at         TEXT,
      responded_at    TEXT,
      created_at      TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS guests_event ON guests(event_id);
  `,
  // 2 — per-user state for the in-app guide (dismissed tips, finished tours)
  `ALTER TABLE users ADD COLUMN guide_state TEXT NOT NULL DEFAULT '{}';`,
  // 3 — themes, external registration link and type-specific data (e.g. exam categories);
  //     guests can belong to a category
  `
    ALTER TABLE events ADD COLUMN theme TEXT NOT NULL DEFAULT 'klasik';
    ALTER TABLE events ADD COLUMN external_url TEXT;
    ALTER TABLE events ADD COLUMN extra_json TEXT;
    ALTER TABLE guests ADD COLUMN category TEXT;
  `,
  // 4 — automatic sending via WhatsApp Business Cloud API (lib/whatsappApi.ts):
  //     last API message id and last API error per guest
  `
    ALTER TABLE guests ADD COLUMN wa_msg_id TEXT;
    ALTER TABLE guests ADD COLUMN wa_error TEXT;
  `,
];

export function migrate(db: DatabaseSync) {
  const current = Number((db.prepare("PRAGMA user_version").get() as { user_version: number }).user_version);
  for (let v = current; v < MIGRATIONS.length; v++) {
    db.exec("BEGIN");
    try {
      db.exec(MIGRATIONS[v]);
      db.exec(`PRAGMA user_version = ${v + 1}`);
      db.exec("COMMIT");
    } catch (e) {
      db.exec("ROLLBACK");
      throw new Error(`Veritabanı geçişi ${v + 1} başarısız: ${(e as Error).message}`);
    }
  }
}

function open(): DatabaseSync {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  const db = new DatabaseSync(process.env.DAVETMATIK_DB_FILE || path.join(DATA_DIR, "davetmatik.db"));
  db.exec("PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;");
  migrate(db);
  return db;
}

/** Run fn inside a transaction (rolls back on error). */
export function tx<T>(fn: () => T): T {
  const d = db();
  d.exec("BEGIN");
  try { const r = fn(); d.exec("COMMIT"); return r; }
  catch (e) { d.exec("ROLLBACK"); throw e; }
}

export function db(): DatabaseSync {
  if (!g.__dmDb) g.__dmDb = open();
  return g.__dmDb;
}

// ---------- Types ----------
export type User = {
  id: number; email: string; name: string;
  account_type: "bireysel" | "firma"; company_name: string | null; phone: string | null;
  guide_state: string;
};
export type EventRow = {
  id: number; user_id: number; slug: string; type: string; name1: string; name2: string | null;
  date: string | null; time: string | null; place: string | null; address: string | null;
  message: string | null; family: string | null; client_name: string | null; client_phone: string | null;
  open_rsvp: number; rsvp_deadline: string | null; design_json: string | null;
  has_image: number; has_photo: number; created_at: string;
  /** Theme id from lib/themes.ts */
  theme: string;
  /** Outside registration form (e.g. the exam's official application page) */
  external_url: string | null;
  /** Type-specific JSON (for "sinav": SinavExtra from lib/sinav.ts) */
  extra_json: string | null;
};
export type Guest = {
  id: number; event_id: number; token: string; name: string; phone: string | null;
  max_people: number; status: "bekliyor" | "katiliyor" | "katilmiyor"; attending_count: number;
  note: string | null; self_registered: number; viewed_at: string | null; sent_at: string | null;
  responded_at: string | null; created_at: string;
  /** Category id (for "sinav" events: one of SinavExtra.categories[].id) */
  category: string | null;
  /** Last WhatsApp Business API message id (automatic sending) */
  wa_msg_id: string | null;
  /** Last WhatsApp Business API error, cleared on success */
  wa_error: string | null;
};

// node:sqlite returns null-prototype objects; normalise to plain objects for React.
export function row<T>(r: unknown): T | undefined {
  return r ? ({ ...(r as object) } as T) : undefined;
}
export function rows<T>(rs: unknown[]): T[] {
  return rs.map((r) => ({ ...(r as object) }) as T);
}
