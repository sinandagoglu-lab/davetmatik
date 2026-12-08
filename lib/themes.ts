/**
 * Invitation themes. Each theme is a set of CSS variables plus a background
 * pattern ("alt zemin"), defined in app/styles/themes.css as `.theme-<id>`.
 * To add a theme: add an entry here AND a matching block in themes.css.
 *
 * Variables every theme defines (use these in invitation / exam page CSS):
 *   --t-bg          page background colour
 *   --t-pattern     background-image for the pattern layer ("alt zemin")
 *   --t-surface     card background
 *   --t-surface-2   subtle secondary surface (tabs, chips)
 *   --t-line        borders
 *   --t-ink         main text
 *   --t-muted       secondary text
 *   --t-accent      primary accent (buttons, active tab)
 *   --t-accent-2    secondary accent (highlights, countdown numbers)
 *   --t-on-accent   text on accent backgrounds
 *   --t-grad        gradient for hero / primary CTA
 *   --t-display     display font family for headings
 */
export type Theme = {
  id: string;
  label: string;
  /** Short description shown in the picker */
  hint: string;
  /** Swatch colours for the picker: [background, accent, accent-2] */
  swatch: [string, string, string];
  dark: boolean;
};

export const THEMES: Theme[] = [
  { id: "klasik",  label: "Klasik Mor", hint: "Davetmatik'in mor–pembe tonları", swatch: ["#140d1d", "#a855f7", "#f472b6"], dark: true },
  { id: "zumrut",  label: "Zümrüt",     hint: "Yeşil ve altın, geometrik desen", swatch: ["#0d2b26", "#1f7a63", "#d4af37"], dark: true },
  { id: "lacivert",label: "Lacivert",   hint: "Gece mavisi ve altın, yıldızlı", swatch: ["#0b1530", "#2f4f9e", "#e0b84f"], dark: true },
  { id: "gul",     label: "Gül",        hint: "Pudra pembe, çiçek deseni",       swatch: ["#fbf1f2", "#c2416b", "#e8a0b4"], dark: false },
  { id: "kum",     label: "Kum",        hint: "Krem ve toprak, sade çizgiler",   swatch: ["#f7f0e4", "#9a5b2e", "#c89b6d"], dark: false },
  { id: "beyaz",   label: "Beyaz",      hint: "Ferah ve sade, noktalı zemin",    swatch: ["#ffffff", "#7c3aed", "#0ea5e9"], dark: false },
];

export const DEFAULT_THEME = "klasik";

export function themeOf(id: string | null | undefined): Theme {
  return THEMES.find((t) => t.id === id) ?? THEMES[0];
}

/** Class name to put on the invitation's root element. */
export function themeClass(id: string | null | undefined) {
  return `theme-${themeOf(id).id}`;
}
