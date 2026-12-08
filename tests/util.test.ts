import { test } from "node:test";
import assert from "node:assert/strict";
import { normalizePhone, formatPhone, slugify, inviteMessage, eventNames, daysUntil } from "../lib/util";
import { parseGuestList } from "../lib/guest-import";
import type { EventRow } from "../lib/db";

test("normalizePhone: Türk cep numarası biçimleri", () => {
  for (const p of ["0532 111 22 33", "05321112233", "5321112233", "+90 532 111 22 33", "0090 532 111 2233", "(0532) 111-22-33"])
    assert.equal(normalizePhone(p), "905321112233", p);
  assert.equal(normalizePhone(""), null);
  assert.equal(normalizePhone(null), null);
  assert.equal(normalizePhone("+49 151 2345 6789"), "4915123456789"); // yabancı numara korunur
});

test("formatPhone", () => {
  assert.equal(formatPhone("905321112233"), "0532 111 22 33");
  assert.equal(formatPhone("4915123456789"), "+4915123456789");
});

test("slugify: Türkçe karakterler", () => {
  assert.equal(slugify("Ayşe & Mehmet"), "ayse-mehmet");
  assert.equal(slugify("Çağrı Öztürk Ğİ"), "cagri-ozturk-gi");
  assert.equal(slugify("!!!"), "davet");
});

test("parseGuestList: Excel'den yapıştırma", () => {
  const list = parseGuestList([
    "Ad\tTelefon\tKişi",            // başlık atlanır
    "Yılmaz Ailesi\t0532 111 22 33\t4",
    "Ahmet Kaya;05441112233;2",
    "Zeynep Demir, 3",
    "",
    "  Elif Şahin  ",
  ].join("\n"));
  assert.deepEqual(list, [
    { name: "Yılmaz Ailesi", phone: "905321112233", maxPeople: 4 },
    { name: "Ahmet Kaya", phone: "905441112233", maxPeople: 2 },
    { name: "Zeynep Demir", phone: null, maxPeople: 3 },
    { name: "Elif Şahin", phone: null, maxPeople: 1 },
  ]);
});

test("parseGuestList: aşırı kişi sayısı yok sayılır", () => {
  assert.equal(parseGuestList("Kalabalık Aile, 500")[0].maxPeople, 1);
});

test("eventNames & inviteMessage", () => {
  const e = { type: "dugun", name1: "Ayşe", name2: "Mehmet", date: "2027-06-12", time: "19:30", place: "Çırağan" } as EventRow;
  assert.equal(eventNames(e), "Ayşe & Mehmet");
  assert.equal(eventNames({ ...e, type: "kina" }), "Ayşe");
  const msg = inviteMessage(e, "Yılmaz Ailesi", "https://x/d/a?k=1");
  assert.match(msg, /^Sayın Yılmaz Ailesi,/);
  assert.match(msg, /Düğünümüze Davetlisiniz/);
  assert.match(msg, /12 Haziran 2027 saat 19:30/);
  assert.ok(msg.endsWith("https://x/d/a?k=1"));
  assert.ok(!/\n\n\n/.test(msg), "boş satırlar tekrarlanmaz");
});

test("daysUntil", () => {
  const d = new Date(); d.setDate(d.getDate() + 10);
  const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  assert.equal(daysUntil(iso), 10);
  assert.equal(daysUntil(null), null);
});
