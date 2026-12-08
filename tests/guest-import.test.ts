import { test } from "node:test";
import assert from "node:assert/strict";
import { parseGuestList, matchCategory } from "../lib/guest-import";
import { SIYER_2027 } from "../lib/sinav";

const cats = SIYER_2027.extra.categories;

test("matchCategory: numara, başlık, kimlik", () => {
  for (const [cell, id] of [["2", "k2"], ["2. Kategori", "k2"], ["2.kategori", "k2"], ["Kategori 3", "k3"], ["k4", "k4"], ["K1", "k1"], ["4. kategori", "k4"], ["Yetişkinler", "k4"]] as const)
    assert.equal(matchCategory(cell, cats), id, cell);
  assert.equal(matchCategory("7", cats), null);
  assert.equal(matchCategory("Ahmet", cats), null);
  assert.equal(matchCategory("2", []), null);
});

test("parseGuestList: sınav listesi kategori sütunuyla", () => {
  const list = parseGuestList([
    "Ad;Telefon;Kategori",
    "Ahmet Yılmaz; 0532 111 22 33; 2",
    "Zeynep Kaya, 05441112233, 4. Kategori",
    "Elif Demir\t05051234567\tk1",
    "Can Öztürk; 3",
    "Ali Veli",
    "Fazla Numara; 0532 000 00 00; 9",
  ].join("\n"), 20, cats);
  assert.deepEqual(list.map((g) => [g.name, g.phone, g.category]), [
    ["Ahmet Yılmaz", "905321112233", "k2"],
    ["Zeynep Kaya", "905441112233", "k4"],
    ["Elif Demir", "905051234567", "k1"],
    ["Can Öztürk", null, "k3"],
    ["Ali Veli", null, null],
    ["Fazla Numara", "905320000000", null],
  ]);
  assert.equal(list[5].maxPeople, 9, "aralık dışı sayı kişi sayısı olarak kalır");
});

test("parseGuestList: kategorisiz etkinlikte eski 3 sütunlu biçim aynen çalışır", () => {
  assert.deepEqual(parseGuestList("Yılmaz Ailesi; 0532 111 22 33; 2"), [{ name: "Yılmaz Ailesi", phone: "905321112233", maxPeople: 2 }]);
  assert.equal(parseGuestList("Ayşe, 2. Kategori")[0].maxPeople, 2);
});
