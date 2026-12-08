import { test } from "node:test";
import assert from "node:assert/strict";
import {
  SIYER_2027, categoriesToText, milestone, milestonesToText, parseSinav, textToCategories, textToMilestones,
} from "../lib/sinav";
import { THEMES, themeOf } from "../lib/themes";
import { statusLabels } from "../lib/util";

test("sınav: kategori metni gidiş-dönüş bilgiyi korur", () => {
  const back = textToCategories(categoriesToText(SIYER_2027.extra.categories));
  assert.equal(back.length, 4);
  assert.deepEqual(back.map((c) => c.id), ["k1", "k2", "k3", "k4"]);
  assert.equal(back[2].book, SIYER_2027.extra.categories[2].book);
  assert.equal(back[3].prize, "6 umre + 150 ödül");
});

test("sınav: tarih satırları ayrıştırılır, türleri tahmin edilir, hatalı satır atlanır", () => {
  const m = textToMilestones("2027-02-14 11:00 | Sınav günü\nbozuk satır\n2027-01-22 | Son başvuru günü\n2027-02-10 | Sınav yerleri bildiriliyor\n2027-03-07 | Kesin sonuçlar");
  assert.equal(m.length, 4);
  assert.equal(m[0].kind, "basvuru-son", "tarihe göre sıralanır");
  assert.equal(m[1].kind, "yer-ilan");
  assert.equal(m[2].kind, "sinav");
  assert.equal(m[2].time, "11:00");
  assert.equal(m[3].kind, "sonuc");
  const x = { ...SIYER_2027.extra, milestones: textToMilestones(milestonesToText(SIYER_2027.extra.milestones)) };
  assert.equal(milestone(x, "basvuru-son")?.date, "2027-01-22");
  assert.equal(milestone(x, "sinav")?.date, "2027-02-14");
});

test("sınav: bozuk veya boş JSON güvenle boş yapıya döner", () => {
  assert.deepEqual(parseSinav(null).categories, []);
  assert.deepEqual(parseSinav("{bozuk").milestones, []);
  assert.equal(parseSinav(JSON.stringify(SIYER_2027.extra)).categories.length, 4);
});

test("tema ve durum etiketleri", () => {
  assert.equal(themeOf("yok").id, THEMES[0].id, "bilinmeyen tema varsayılana döner");
  assert.equal(themeOf("zumrut").label, "Zümrüt");
  assert.equal(statusLabels("sinav").katiliyor, "Başvurdu");
  assert.equal(statusLabels("dugun").katiliyor, "Katılıyor");
});

import { rowsToCategories, rowsToMilestones } from "../lib/sinav";

test("sınav formu: kategori satırları okunur, boş başlıklı satır atlanır, yeni id sırayla verilir", () => {
  const f: Record<string, string> = { cat_0_title: "1. Kategori", cat_0_who: "Çocuklar", cat_1_title: " ", cat_2_title: "Yetişkin", cat_2_prize: "6 umre" };
  const c = rowsToCategories((k) => f[k] ?? "");
  assert.deepEqual(c.map((x) => [x.id, x.title]), [["k1", "1. Kategori"], ["k2", "Yetişkin"]]);
  assert.equal(c[1].prize, "6 umre");
  assert.equal(c[0].book, undefined);
});

test("sınav formu: tarih satırları; seçilen tür kullanılır, geçersiz tarih atlanır, boş açıklama türden gelir", () => {
  const f: Record<string, string> = {
    ms_0_date: "2027-02-14", ms_0_time: "11:00", ms_0_kind: "sinav", ms_0_label: "",
    ms_1_date: "bozuk", ms_1_label: "X",
    ms_2_date: "2027-01-22", ms_2_kind: "basvuru-son", ms_2_label: "Son gün", ms_2_time: "abc",
  };
  const m = rowsToMilestones((k) => f[k] ?? "");
  assert.equal(m.length, 2);
  assert.deepEqual([m[0].kind, m[0].label, m[0].time], ["basvuru-son", "Son gün", undefined]);
  assert.deepEqual([m[1].kind, m[1].label, m[1].time], ["sinav", "Sınav günü", "11:00"]);
});

test("sınav formu: mevcut kategorilerin id'leri korunur (silinen kategori diğerlerini kaydırmaz)", () => {
  // k1..k4 existed; the user cleared the title of category 2 and filled a new 5th row.
  const f: Record<string, string> = {
    cat_0_title: "1. Kategori", cat_0_id: "k1",
    cat_1_title: "", cat_1_id: "k2",
    cat_2_title: "3. Kategori", cat_2_id: "k3",
    cat_3_title: "4. Kategori", cat_3_id: "k4",
    cat_4_title: "Yeni",
  };
  const c = rowsToCategories((k) => f[k] ?? "");
  assert.deepEqual(c.map((x) => x.id), ["k1", "k3", "k4", "k5"]);
  // Tampered / duplicate ids are not trusted.
  const g: Record<string, string> = { cat_0_title: "A", cat_0_id: "k2", cat_1_title: "B", cat_1_id: "k2", cat_2_title: "C", cat_2_id: "<x>" };
  assert.deepEqual(rowsToCategories((k) => g[k] ?? "").map((x) => x.id), ["k2", "k3", "k4"]);
});

test("isEmptySinav: boş form verisi saklanmaz, dolu olan saklanır", async () => {
  const { isEmptySinav, EMPTY_SINAV } = await import("../lib/sinav");
  assert.equal(isEmptySinav({ ...EMPTY_SINAV }), true);
  assert.equal(isEmptySinav(SIYER_2027.extra), false);
});

import { SIYER_2027 as S27, isOwnPosterUrl, prizeTablesToText, prizeTotal, textToPrizeTables } from "../lib/sinav";

test("ödüller: şablon toplamları şartnameyle aynı (umre hariç)", () => {
  const t = Object.fromEntries(S27.extra.categories.map((c) => [c.id, (c.prizeTables ?? []).map(prizeTotal)]));
  assert.deepEqual(t, { k1: [402], k2: [301, 301], k3: [150], k4: [150] });
  const umre = S27.extra.categories.flatMap((c) => c.prizeTables ?? []).flatMap((x) => x.items).filter((i) => /umre/i.test(i.name));
  assert.equal(umre.reduce((n, i) => n + i.qty, 0), 10, "toplam 10 umre");
  assert.equal(S27.extra.categories.reduce((n, c) => n + (c.posters?.length ?? 0), 0), 5, "5 afiş");
});

test("ödüller: metin biçimi gidiş-dönüş; alt grup başlığı, hatalı satır ve adet temizliği", () => {
  const k2 = S27.extra.categories[1].prizeTables!;
  assert.deepEqual(textToPrizeTables(prizeTablesToText(k2)), k2.map((t) => ({ ...t, items: t.items.map((i) => ({ ...i, note: i.note })) })));
  const p = textToPrizeTables("Tablet | 10 adet | 8 inç\nbozuk\nSıfır | 0\n## Lise\nDrone | 7");
  assert.equal(p.length, 2);
  assert.deepEqual(p[0].items, [{ name: "Tablet", qty: 10, note: "8 inç" }]);
  assert.equal(p[1].title, "Lise");
});

test("afiş: yalnızca kendi sunduğumuz adresler kabul edilir", () => {
  assert.ok(isOwnPosterUrl("/sablon/siyer2027/afis-k1.jpg", "x"));
  assert.ok(isOwnPosterUrl("/gorsel/siyer-ab/afis/k2-abc.jpg", "siyer-ab"));
  assert.ok(!isOwnPosterUrl("/gorsel/baska/afis/k2-abc.jpg", "siyer-ab"), "başka etkinliğin afişi");
  assert.ok(!isOwnPosterUrl("https://kotu.site/a.jpg", "x"));
  assert.ok(!isOwnPosterUrl("/sablon/../data/davetmatik.db", "x"));
  assert.ok(!isOwnPosterUrl("javascript:alert(1)", "x"));
});
