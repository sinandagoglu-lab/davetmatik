import { test } from "node:test";
import assert from "node:assert/strict";
import { catColor, catIndex } from "../lib/catColors";

function lum(hex: string) {
  const [r, g, b] = [1, 3, 5].map((o) => parseInt(hex.slice(o, o + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contrast(a: string, b: string) {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

test("kategori renkleri: WCAG AA kontrast (fg/bg, beyaz/ring, beyaz/fg)", () => {
  for (let i = 0; i < 8; i++) {
    const c = catColor(i);
    assert.ok(contrast(c.fg, c.bg) >= 4.5, `${i}: fg/bg ${contrast(c.fg, c.bg).toFixed(2)}`);
    assert.ok(contrast("#ffffff", c.ring) >= 4.5, `${i}: beyaz/ring ${contrast("#ffffff", c.ring).toFixed(2)}`);
    assert.ok(contrast("#ffffff", c.fg) >= 4.5, `${i}: beyaz/fg ${contrast("#ffffff", c.fg).toFixed(2)}`);
  }
});

test("kategori renkleri: ilk dört kategori birbirinden farklı, 5+ çalışır", () => {
  const rings = [0, 1, 2, 3, 4].map((i) => catColor(i).ring);
  assert.equal(new Set(rings).size, 5);
  assert.equal(catColor(1).label, "Ortaokul");
  assert.equal(catColor(4).label, "Kategori 5");
  assert.equal(catColor(-1).ring, catColor(0).ring);
  assert.equal(catIndex("k3"), 2);
  assert.equal(catIndex("x"), -1);
});
