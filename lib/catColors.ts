/**
 * Shared colour palette for exam categories (panel + invitation page use the same
 * colours so a category is recognisable everywhere). Pure module — safe on client and server.
 *
 * The first four follow the Siyer 2027 prize posters (public/sablon/siyer2027/afis-k*.jpg),
 * nudged so the four stay easy to tell apart:
 *  - k1 (4–5. sınıf): warm amber — the poster's sunlit gold / wooden table tones (#d18c56).
 *    Its green title would clash with k2's 7–8 poster, so k1 takes the warm accent.
 *  - k2 (ortaokul):   deep green — the 7–8. sınıf poster (#0c4f13). The 6. sınıf poster is
 *    maroon, which would clash with k4, so k2 follows its green poster.
 *  - k3 (lise):       royal blue — the poster's blue frame (#0753ac).
 *  - k4 (yetişkin):   crimson — the Umre poster's red (#8b1012 / #6d070c).
 *
 * Contrast (WCAG AA, checked in tests/catColors.test.ts): fg on bg ≥ 4.5, white on ring ≥ 4.5
 * and white on fg ≥ 4.5 (the invitation uses fg as a filled badge too).
 */
export type CatColor = { fg: string; bg: string; ring: string; label: string };

export const CAT_PALETTE: Omit<CatColor, "label">[] = [
  { fg: "#8a4a0b", bg: "#fdedc8", ring: "#b45309" }, // k1 · kehribar (afis-k1)
  { fg: "#14532d", bg: "#dcf5e3", ring: "#15803d" }, // k2 · yeşil (afis-k2-78)
  { fg: "#0a3d82", bg: "#dde9fb", ring: "#0753ac" }, // k3 · lacivert-mavi (afis-k3)
  { fg: "#7f1012", bg: "#fbe1e1", ring: "#a3161a" }, // k4 · kırmızı (afis-k4)
];

/** Used for a 5th+ category (not in the siyer template); hues away from the four above. */
const FALLBACK: Omit<CatColor, "label">[] = [
  { fg: "#5b21b6", bg: "#ede9fe", ring: "#6d28d9" }, // mor
  { fg: "#115e59", bg: "#ccfbf1", ring: "#0f766e" }, // turkuaz
  { fg: "#9d174d", bg: "#fce7f3", ring: "#be185d" }, // pembe
];

/** Short audience label for the n-th category of the siyer template; generic fallback after that. */
const AUDIENCE = ["Çocuk", "Ortaokul", "Lise", "Yetişkin"];

export function catColor(index: number): CatColor {
  const i = Math.max(0, Math.floor(index) || 0);
  const pal = i < CAT_PALETTE.length ? CAT_PALETTE[i] : FALLBACK[(i - CAT_PALETTE.length) % FALLBACK.length];
  return { ...pal, label: AUDIENCE[i] ?? `Kategori ${i + 1}` };
}

/** Index of a category id like "k3" → 2 (falls back to -1). */
export function catIndex(id: string | null | undefined): number {
  const m = id?.match(/^k(\d+)$/);
  return m ? Number(m[1]) - 1 : -1;
}
