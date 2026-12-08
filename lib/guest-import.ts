import { normalizePhone } from "./util";

export type ParsedGuest = { name: string; phone: string | null; maxPeople: number; category?: string | null };

/** Minimal category shape needed for matching (SinavCategory satisfies it). */
export type ImportCategory = { id: string; title: string; who?: string };

const lower = (s: string) => s.toLocaleLowerCase("tr-TR").replace(/\s+/g, " ").trim();

/**
 * Map a pasted cell to a category id: "k2", "2", "2. Kategori", "Kategori 2", "2.kategori",
 * the exact title or the "who" text. Returns null when nothing matches.
 */
export function matchCategory(cell: string, cats: ImportCategory[]): string | null {
  const c = lower(cell);
  if (!c || !cats.length) return null;
  const byId = cats.find((k) => lower(k.id) === c);
  if (byId) return byId.id;
  const byTitle = cats.find((k) => lower(k.title) === c || (k.who && lower(k.who) === c));
  if (byTitle) return byTitle.id;
  const m = c.match(/^(?:(\d{1,2})\s*\.?\s*(?:kategori|kat\.?)?|(?:kategori|kat\.?)\s*(\d{1,2}))$/);
  const n = m ? Number(m[1] ?? m[2]) : NaN;
  if (n >= 1 && n <= cats.length) {
    // Prefer a category whose title starts with that number, else the n-th one.
    return cats.find((k) => new RegExp(`^${n}\\s*\\.`).test(lower(k.title)))?.id ?? cats[n - 1].id;
  }
  return null;
}

/**
 * Parse a pasted guest list: one guest per line, "Name, phone, count" separated by
 * comma, semicolon or tab (rows copied from Excel work as-is). Phone and count are optional;
 * header rows ("Ad", "İsim", "Name") are skipped. Pure function — unit tested.
 *
 * When `categories` is given (exam events), an extra column picks the category:
 * "Ahmet Yılmaz; 0532…; 2", "…; 2. Kategori" or "…; k2". A bare number is then read as the
 * category (people count means nothing for applications), unless it is out of range.
 */
export function parseGuestList(text: string, maxPeople = 20, categories?: ImportCategory[]): ParsedGuest[] {
  const out: ParsedGuest[] = [];
  const cats = categories ?? [];
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    const parts = line.split(/\t|;|,/).map((p) => p.trim());
    const name = parts[0];
    if (!name || /^(ad|adı|ad soyad|isim|name)$/i.test(name)) continue;
    let phone: string | null = null;
    let count = 1;
    let category: string | null = null;
    for (const p of parts.slice(1)) {
      const digits = p.replace(/\D/g, "");
      if (digits.length >= 10) { phone = normalizePhone(p); continue; }
      const cat: string | null = category ? null : matchCategory(p, cats);
      if (cat) { category = cat; continue; }
      if (/^\d+$/.test(p.replace(/\s/g, "")) || !cats.length) {
        if (digits && Number(digits) > 0 && Number(digits) <= maxPeople) count = Number(digits);
      }
    }
    const g: ParsedGuest = { name: name.slice(0, 120), phone, maxPeople: count };
    if (categories) g.category = category;
    out.push(g);
  }
  return out;
}
