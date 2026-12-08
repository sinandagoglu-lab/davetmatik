import { test } from "node:test";
import assert from "node:assert/strict";
import { buildQueue, composeMessage, validPhone, type QueueGuest } from "../lib/sendQueue";
import type { EventRow } from "../lib/db";

let n = 0;
const g = (p: Partial<QueueGuest>): QueueGuest => ({
  id: ++n, token: `t${n}`, name: `Kişi ${n}`, phone: "905321110000", status: "bekliyor", category: null,
  sent_at: null, viewed_at: null, responded_at: null, self_registered: 0, ...p,
});

test("kuyruk: telefonsuz, geçersiz ve zaten gönderilenler atlanır, sebebi yazılır", () => {
  const r = buildQueue([
    g({ name: "Telefonsuz", phone: null }),
    g({ name: "Bozuk", phone: "123" }),
    g({ name: "Gitti", phone: "05321110001", sent_at: "2026-12-01 10:00:00" }),
    g({ name: "Yeni", phone: "0532 111 00 02" }),
  ]);
  assert.deepEqual(r.items.map((i) => i.guests[0].name), ["Yeni"]);
  assert.equal(r.items[0].phone, "905321110002", "numara normalize edilir");
  assert.deepEqual(r.skipped.map((s) => s.reason), ["telefon-yok", "gecersiz-numara", "zaten-gonderildi"]);
  assert.equal(buildQueue([g({ phone: "05321110003", sent_at: "x" })], { resend: true }).items.length, 1, "yeniden gönder seçilirse dahil");
});

test("kuyruk: aynı numaradaki kişiler tek mesajda birleşir", () => {
  const r = buildQueue([
    g({ name: "Ali (veli)", phone: "05321119999", category: "k2" }),
    g({ name: "Ayşe", phone: "+90 532 111 99 99", category: "k1" }),
  ], { categoryOrder: ["k1", "k2"] });
  assert.equal(r.items.length, 1);
  assert.deepEqual(r.items[0].guests.map((x) => x.name), ["Ayşe", "Ali (veli)"], "kategori sırasına göre");
  assert.match(r.items[0].reason, /aynı numarada 2 kişi/);
});

test("kuyruk: sıra = hiç ulaşılmayan → açmayan → cevapsız; sonra kategori ve isim", () => {
  const r = buildQueue([
    g({ name: "Cevapsız", phone: "05320000001", sent_at: "a", viewed_at: "b" }),
    g({ name: "Açmadı", phone: "05320000002", sent_at: "a" }),
    g({ name: "Zeynep", phone: "05320000003", category: "k2" }),
    g({ name: "Ahmet", phone: "05320000004", category: "k2" }),
    g({ name: "Can", phone: "05320000005", category: "k1" }),
  ], { resend: true, categoryOrder: ["k1", "k2"] });
  assert.deepEqual(r.items.map((i) => i.guests[0].name), ["Can", "Ahmet", "Zeynep", "Açmadı", "Cevapsız"]);
});

test("kuyruk: hatırlatma hedefi ve 'zaten gönderildi' tahmini uygulanır", () => {
  const reminder = { timing: { kind: "date" as const, date: "2027-01-15" }, audience: { statuses: ["bekliyor" as const] } };
  const r = buildQueue([
    g({ name: "Başvurdu", phone: "05320000011", status: "katiliyor" }),
    g({ name: "Eski mesaj", phone: "05320000012", sent_at: "2026-12-01 10:00:00" }),
    g({ name: "Bu hafta gitti", phone: "05320000013", sent_at: "2027-01-14 10:00:00" }),
  ], { reminder });
  assert.deepEqual(r.items.map((i) => i.guests[0].name), ["Eski mesaj"]);
  assert.deepEqual(r.skipped.map((s) => s.reason).sort(), ["hedef-disi", "zaten-gonderildi"]);
});

test("numara doğrulama ve birleşik mesaj", () => {
  assert.ok(validPhone("905321234567"));
  assert.ok(!validPhone("90212123456"), "sabit hat WhatsApp için geçersiz");
  assert.ok(validPhone("4915112345678"), "yurt dışı");
  const e = { type: "dugun", name1: "Ayşe", name2: "Mehmet", date: "2027-05-01", time: "19:00", place: "Salon", extra_json: null } as EventRow;
  const msg = composeMessage(e, [g({ name: "Ali" }), g({ name: "Veli" })], (x) => `https://d/${x.token}`);
  assert.match(msg, /^Sayın Ali,/);
  assert.match(msg, /• Veli: https:\/\/d\/t\d+/);
});
