import { test } from "node:test";
import assert from "node:assert/strict";
import { remindersFor, addDays, diffDays, matches, sentFor, nextReminder, stateLabel } from "../lib/reminders";
import { SIYER_2027 } from "../lib/sinav";
import { inviteMessage } from "../lib/util";
import type { EventRow } from "../lib/db";

const sinav = {
  id: 1, type: "sinav", name1: SIYER_2027.name, name2: null, date: SIYER_2027.date, time: SIYER_2027.time,
  place: null, address: null, rsvp_deadline: null, external_url: SIYER_2027.external_url,
  extra_json: JSON.stringify(SIYER_2027.extra), slug: "siyer",
} as unknown as EventRow;
const day = (s: string) => new Date(s + "T10:00:00");
const dateOf = (r: { timing: { kind: string; date?: string } }) => (r.timing.kind === "date" ? r.timing.date : null);

test("tarih yardımcıları", () => {
  assert.equal(addDays("2027-01-22", -7), "2027-01-15");
  assert.equal(addDays("2027-03-01", -1), "2027-02-28");
  assert.equal(diffDays("2026-12-31", "2027-01-02"), 2);
});

test("sınav: SIYER_2027 kilometre taşlarından hatırlatmalar", () => {
  const list = remindersFor(sinav, day("2026-12-08"));
  const ids = list.map((r) => r.id);
  assert.deepEqual(ids, ["basvuru-1hafta", "basvuru-yarin", "kitap", "sinav-yeri", "sinav-yarin", "cevap-anahtari", "sonuclar"]);
  const by = Object.fromEntries(list.map((r) => [r.id, r]));
  assert.equal(dateOf(by["basvuru-1hafta"]), "2027-01-15");
  assert.equal(dateOf(by["basvuru-yarin"]), "2027-01-21");
  assert.equal(dateOf(by["sinav-yeri"]), "2027-02-10");
  assert.equal(dateOf(by["sinav-yarin"]), "2027-02-13");
  assert.deepEqual(by["cevap-anahtari"].timing, { kind: "date", date: "2027-02-14", time: "23:00" });
  assert.deepEqual(by["basvuru-1hafta"].audience.statuses, ["bekliyor"]);
  assert.deepEqual(by["sinav-yarin"].audience.statuses, ["katiliyor"]);
  assert.deepEqual(by["kitap"].audience.statuses, ["katiliyor"]);
  assert.equal(by["kitap"].timing.kind, "after-answer");
  // dated reminders are in chronological order
  const dates = list.map(dateOf).filter(Boolean) as string[];
  assert.deepEqual(dates, [...dates].sort());
  assert.equal(by["basvuru-1hafta"].state, "yakinda");
  assert.equal(by["basvuru-1hafta"].days, 38);
});

test("sınav: mesaj içerikleri", () => {
  const by = Object.fromEntries(remindersFor(sinav, day("2026-12-08")).map((r) => [r.id, r]));
  const m1 = by["basvuru-1hafta"].message("Ahmet Yılmaz", "https://x/d/siyer?k=1");
  assert.match(m1, /^Sayın Ahmet Yılmaz,/);
  assert.match(m1, /1 hafta kaldı/);
  assert.match(m1, /22 Ocak 2027/);
  assert.ok(m1.endsWith("https://x/d/siyer?k=1"));
  assert.ok(!/\n\n\n/.test(m1));
  assert.match(by["basvuru-yarin"].message("A", "L"), /Yarın .*son başvuru günü/);
  const g = (category: string | null) => ({ name: "A", status: "katiliyor" as const, category });
  const k1 = by["kitap"].message("A", "L", g("k1"));
  assert.match(k1, /Gül Çağının Hikâyesi/);
  assert.match(k1, /okumaya başlayın/);
  assert.ok(!/Peygamberimiz/.test(k1), "yalnızca kendi kategorisinin kitabı");
  const all = by["kitap"].message("", "L", g(null));
  assert.match(all, /Gül Çağının Hikâyesi/); assert.match(all, /Mehmet Ali Gönül/);
  assert.match(by["sinav-yeri"].message("A", "L"), /sınav yeriniz açıklandı/i);
  const exam = by["sinav-yarin"].message("A", "L");
  for (const re of [/saat 11:00/, /kimlik/i, /Kurşun kalem/, /telefonu salona alınmaz/, /30 dakika/]) assert.match(exam, re);
  assert.match(by["cevap-anahtari"].message("A", "L"), /Cevap anahtarı yayımlandı|cevap anahtarı yayımlandı/);
  assert.match(by["basvuru-yarin"].message("", "L"), /^Merhaba,/, "grup mesajı");
});

test("sınav: eksik kilometre taşları atlanır, durumlar bugüne göre", () => {
  const x = { ...SIYER_2027.extra, milestones: SIYER_2027.extra.milestones.filter((m) => m.kind !== "basvuru-son" && m.kind !== "yer-ilan") };
  const e = { ...sinav, extra_json: JSON.stringify(x) } as EventRow;
  const ids = remindersFor(e, day("2027-02-13")).map((r) => r.id);
  assert.ok(!ids.includes("basvuru-1hafta") && !ids.includes("basvuru-yarin") && !ids.includes("sinav-yeri"));
  const list = remindersFor(sinav, day("2027-02-13"));
  const by = Object.fromEntries(list.map((r) => [r.id, r]));
  assert.equal(by["sinav-yarin"].state, "bugun");
  assert.equal(stateLabel(by["sinav-yarin"]), "Bugün gönderilmeli");
  assert.equal(by["sinav-yeri"].state, "gecti");
  assert.equal(by["cevap-anahtari"].state, "yakinda");
  assert.equal(stateLabel(by["cevap-anahtari"]), "Yarın");
  assert.equal(nextReminder(list)?.id, "sinav-yarin");
  assert.deepEqual(remindersFor({ ...sinav, extra_json: null } as EventRow, day("2027-01-01")), []);
});

test("hedef kitle ve gönderildi tahmini", () => {
  const [r] = remindersFor(sinav, day("2026-12-08")).filter((r) => r.id === "kitap");
  assert.ok(matches(r, { status: "katiliyor", category: "k3" }));
  assert.ok(!matches(r, { status: "bekliyor", category: "k3" }));
  assert.ok(matches({ audience: { statuses: ["katiliyor"], category: "k1" } }, { status: "katiliyor", category: "k1" }));
  assert.ok(!matches({ audience: { statuses: ["katiliyor"], category: "k1" } }, { status: "katiliyor", category: "k3" }));
  assert.ok(sentFor(r, { sent_at: "2027-01-02 10:00:00", responded_at: "2027-01-01 10:00:00" }));
  assert.ok(!sentFor(r, { sent_at: "2026-12-01 10:00:00", responded_at: "2027-01-01 10:00:00" }));
  const [w] = remindersFor(sinav, day("2026-12-08")).filter((r) => r.id === "basvuru-1hafta");
  assert.ok(sentFor(w, { sent_at: "2027-01-14 18:00:00" }));
  assert.ok(!sentFor(w, { sent_at: "2026-12-01 18:00:00" }), "ilk davet hatırlatma sayılmaz");
});

test("diğer türler: genel hatırlatmalar", () => {
  const e = { type: "dugun", name1: "Ayşe", name2: "Mehmet", date: "2027-06-12", time: "19:30", place: "Çırağan", address: "Beşiktaş", rsvp_deadline: "2027-06-01", extra_json: null } as unknown as EventRow;
  const list = remindersFor(e, day("2027-05-01"));
  assert.deepEqual(list.map((r) => r.id), ["cevap-yok", "1-hafta", "yarin"]);
  assert.equal(dateOf(list[0]), "2027-05-29");
  assert.deepEqual(list[0].audience.statuses, ["bekliyor"]);
  const y = list[2].message("Yılmaz Ailesi", "L");
  assert.match(y, /Yarın görüşmek üzere! Ayşe & Mehmet/);
  assert.match(y, /saat 19:30/);
  assert.match(y, /google\.com\/maps/);
  const noDate = remindersFor({ ...e, date: null, rsvp_deadline: null } as EventRow, day("2027-05-01"));
  assert.deepEqual(noDate.map((r) => [r.id, r.state]), [["cevap-yok", "surekli"]]);
});

test("inviteMessage: sınav davet metni", () => {
  const msg = inviteMessage(sinav, "Ahmet Yılmaz", "https://x/d/siyer?k=1");
  assert.match(msg, /^Sayın Ahmet Yılmaz,/);
  assert.match(msg, /Peygamber Sevdalıları Vakfı tarafından düzenlenen bu yarışmaya davetlisiniz/);
  assert.match(msg, /Son başvuru: 22 Ocak 2027/);
  assert.match(msg, /Davetiye ve başvuru bilgileri:\nhttps:\/\/x\/d\/siyer\?k=1$/);
  assert.ok(!/\n\n\n/.test(msg));
});
