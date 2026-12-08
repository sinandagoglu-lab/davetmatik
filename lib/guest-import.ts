import { normalizePhone } from "./util";

export type ParsedGuest = { name: string; phone: string | null; maxPeople: number; category?: string | null };

/**
 * Parse a pasted guest list: one guest per line, "Name, phone, count" separated by
 * comma, semicolon or tab (rows copied from Excel work as-is). Phone and count are optional;
 * header rows ("Ad", "İsim", "Name") are skipped. Pure function — unit tested.
 */
export function parseGuestList(text: string, maxPeople = 20): ParsedGuest[] {
  const out: ParsedGuest[] = [];
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    const parts = line.split(/\t|;|,/).map((p) => p.trim());
    const name = parts[0];
    if (!name || /^(ad|adı|ad soyad|isim|name)$/i.test(name)) continue;
    let phone: string | null = null;
    let count = 1;
    for (const p of parts.slice(1)) {
      const digits = p.replace(/\D/g, "");
      if (digits.length >= 10) phone = normalizePhone(p);
      else if (digits && Number(digits) > 0 && Number(digits) <= maxPeople) count = Number(digits);
    }
    out.push({ name: name.slice(0, 120), phone, maxPeople: count });
  }
  return out;
}
