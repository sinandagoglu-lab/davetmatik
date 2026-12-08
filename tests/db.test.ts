import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { MIGRATIONS, migrate } from "../lib/db";

const version = (d: DatabaseSync) => (d.prepare("PRAGMA user_version").get() as { user_version: number }).user_version;
const columns = (d: DatabaseSync, t: string) => (d.prepare(`PRAGMA table_info(${t})`).all() as { name: string }[]).map((c) => c.name);

test("migrate: boş veritabanı son sürüme gelir", () => {
  const d = new DatabaseSync(":memory:");
  migrate(d);
  assert.equal(version(d), MIGRATIONS.length);
  assert.ok(columns(d, "users").includes("guide_state"));
  assert.ok(columns(d, "guests").includes("wa_msg_id") && columns(d, "guests").includes("wa_error"), "şema 4: WhatsApp API alanları");
  migrate(d); // ikinci kez çalıştırmak güvenli
  assert.equal(version(d), MIGRATIONS.length);
});

test("migrate: eski (sürümsüz) veritabanı verisi korunarak yükseltilir", () => {
  const d = new DatabaseSync(":memory:");
  d.exec(MIGRATIONS[0]); // ilk sürümdeki tablolar, user_version = 0
  d.prepare("INSERT INTO users (email, password_hash, name, account_type) VALUES ('a@b.c', 'x', 'A', 'bireysel')").run();
  migrate(d);
  const u = d.prepare("SELECT email, guide_state FROM users").get() as { email: string; guide_state: string };
  assert.equal(u.email, "a@b.c");
  assert.equal(u.guide_state, "{}");
});

test("şema: davetli durumu yalnızca izinli değerleri kabul eder", () => {
  const d = new DatabaseSync(":memory:");
  migrate(d);
  d.exec("PRAGMA foreign_keys = ON");
  d.prepare("INSERT INTO users (email, password_hash, name, account_type) VALUES ('a@b.c','x','A','firma')").run();
  d.prepare("INSERT INTO events (user_id, slug, type, name1) VALUES (1, 's', 'dugun', 'A')").run();
  assert.throws(() => d.prepare("INSERT INTO guests (event_id, token, name, status) VALUES (1, 't', 'X', 'belki')").run());
  d.prepare("INSERT INTO guests (event_id, token, name) VALUES (1, 't2', 'Y')").run();
  d.prepare("DELETE FROM events WHERE id = 1").run();
  assert.equal((d.prepare("SELECT COUNT(*) n FROM guests").get() as { n: number }).n, 0, "etkinlik silinince davetliler de silinir");
});
