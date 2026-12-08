/**
 * Shared colour palette for exam categories (panel + invitation page use the same
 * colours so a category is recognisable everywhere). Pure module — safe on client and server.
 */
export type CatColor = { fg: string; bg: string; ring: string; label: string };

const PALETTE: Omit<CatColor, "label">[] = [
  { fg: "#1d4ed8", bg: "#dbeafe", ring: "#2563eb" }, // mavi
  { fg: "#6d28d9", bg: "#ede9fe", ring: "#7c3aed" }, // mor
  { fg: "#0f766e", bg: "#ccfbf1", ring: "#0d9488" }, // turkuaz
  { fg: "#b45309", bg: "#fef3c7", ring: "#d97706" }, // kehribar
];

/** Short audience label for the n-th category of the siyer template; generic fallback after that. */
const AUDIENCE = ["Çocuk", "Ortaokul", "Lise", "Yetişkin"];

export function catColor(index: number): CatColor {
  const i = Math.max(0, index);
  return { ...PALETTE[i % PALETTE.length], label: AUDIENCE[i] ?? `Kategori ${i + 1}` };
}

/** Index of a category id like "k3" → 2 (falls back to -1). */
export function catIndex(id: string | null | undefined): number {
  const m = id?.match(/^k(\d+)$/);
  return m ? Number(m[1]) - 1 : -1;
}
