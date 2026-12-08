/**
 * "Sınav / Yarışma" events: data stored in events.extra_json.
 * Registration itself happens on an outside site (events.external_url);
 * Davetmatik invites people, sends them there and tracks who applied.
 *
 * Guest status meaning for this event type (same DB values, different labels):
 *   bekliyor   → "Henüz başvurmadı"
 *   katiliyor  → "Başvurdu"
 *   katilmiyor → "Katılmayacak"
 */

export type SinavCategory = {
  /** Stable id stored in guests.category, e.g. "k1" */
  id: string;
  /** e.g. "1. Kategori" */
  title: string;
  /** Who may enter, e.g. "4. ve 5. sınıf öğrencileri" */
  who: string;
  /** Book the questions come from, e.g. "Sadullah Aydın — Gül Çağının Hikâyesi" */
  book?: string;
  /** Exam format, e.g. "60 soru · 90 dk · 4 şık" */
  format?: string;
  /** Prize summary for the category, e.g. "4 umre + 150 ödül" */
  prize?: string;
};

export type SinavMilestone = {
  /** YYYY-MM-DD */
  date: string;
  /** HH:MM, optional */
  time?: string;
  label: string;
  /** Well-known milestones used for countdowns and reminders */
  kind?: "basvuru-son" | "yer-ilan" | "sinav" | "sonuc" | "diger";
};

export type SinavExtra = {
  /** Organiser shown on the page, e.g. "Peygamber Sevdalıları Vakfı" */
  organizer?: string;
  categories: SinavCategory[];
  milestones: SinavMilestone[];
  /** One-line prize summary for the whole event */
  prizes?: string;
  /** "Have these ready before you open the form" list */
  checklist: string[];
  /** What to bring on exam day */
  examDay: string[];
  /** Optional link to the official rules (şartname) */
  rulesUrl?: string;
};

export const EMPTY_SINAV: SinavExtra = { categories: [], milestones: [], checklist: [], examDay: [] };

/** Ready-made template for the 2027 "O'nu Oku, O'nu Yaşa" siyer competition (from its 2027 şartname). */
export const SIYER_2027: { name: string; external_url: string; date: string; time: string; extra: SinavExtra } = {
  name: "O'nu Oku, O'nu Yaşa Siyer Yarışması 2027",
  external_url: "https://siyersinavi-peygambersevdalilari.com/basvuru-formu.html",
  date: "2027-02-14",
  time: "11:00",
  extra: {
    organizer: "Peygamber Sevdalıları Vakfı",
    rulesUrl: "https://siyersinavi-peygambersevdalilari.com/img/Yarisma-Sartnamesi-2027.pdf",
    prizes: "10 umre, 1.304 ödül (bilgisayar, tablet, drone, altın…) ve kurayla 40 gram altın",
    categories: [
      { id: "k1", title: "1. Kategori", who: "4. ve 5. sınıf öğrencileri", book: "Sadullah Aydın — Gül Çağının Hikâyesi", format: "60 soru · 90 dk · 4 şık", prize: "402 ödül" },
      { id: "k2", title: "2. Kategori", who: "6., 7. ve 8. sınıf öğrencileri", book: "Mehmet Ali Gönül — Peygamberimiz", format: "60 soru · 90 dk · 4 şık", prize: "602 ödül" },
      { id: "k3", title: "3. Kategori", who: "Lise öğrencileri (ve örgün eğitimde okumayan 2011 sonrası doğumlular)", book: "Suat Çetin — Hidayet Rehberi Hz. Muhammed", format: "75 soru · 90 dk · 5 şık", prize: "4 umre + 150 ödül" },
      { id: "k4", title: "4. Kategori", who: "Yetişkinler", book: "Suat Çetin — Hidayet Rehberi Hz. Muhammed", format: "75 soru · 90 dk · 5 şık", prize: "6 umre + 150 ödül" },
    ],
    milestones: [
      { date: "2026-10-26", label: "Başvurular başladı", kind: "diger" },
      { date: "2027-01-22", label: "Son başvuru günü", kind: "basvuru-son" },
      { date: "2027-02-10", label: "Sınav yerleri bildiriliyor (10–13 Şubat)", kind: "yer-ilan" },
      { date: "2027-02-14", time: "11:00", label: "Sınav günü", kind: "sinav" },
      { date: "2027-03-07", time: "20:00", label: "Kesin sonuçlar", kind: "sonuc" },
    ],
    checklist: [
      "T.C. kimlik numarası",
      "Cep telefonu (öğrenciler için veli veya rehber öğretmen)",
      "Doğum yılı ve eğitim durumu (sınıf)",
      "Sınava girmek istediğiniz il, ilçe ve okul",
    ],
    examDay: [
      "Fotoğraflı resmî kimlik (nüfus cüzdanı, ehliyet, pasaport)",
      "Kurşun kalem ve silgi",
      "Cep telefonu salona alınmaz",
      "İlk 30 dakikadan sonra gelen sınava alınmaz",
    ],
  },
};

export function parseSinav(json: string | null | undefined): SinavExtra {
  if (!json) return { ...EMPTY_SINAV };
  try {
    const x = JSON.parse(json) as Partial<SinavExtra>;
    return {
      ...EMPTY_SINAV,
      ...x,
      categories: Array.isArray(x.categories) ? x.categories : [],
      milestones: Array.isArray(x.milestones) ? x.milestones : [],
      checklist: Array.isArray(x.checklist) ? x.checklist : [],
      examDay: Array.isArray(x.examDay) ? x.examDay : [],
    };
  } catch {
    return { ...EMPTY_SINAV };
  }
}

export function milestone(x: SinavExtra, kind: NonNullable<SinavMilestone["kind"]>) {
  return x.milestones.find((m) => m.kind === kind);
}

export function categoryTitle(x: SinavExtra, id: string | null | undefined) {
  return x.categories.find((c) => c.id === id)?.title ?? null;
}

// ---------- Plain-text form format (event form textareas) ----------
// Categories: one per line → "Başlık | Kimler | Kitap | Format | Ödül"
// Milestones: one per line → "2027-01-22 | Son başvuru günü"  (or "2027-02-14 11:00 | Sınav günü")
// Lists:      one item per line

const KIND_GUESS: [RegExp, SinavMilestone["kind"]][] = [
  [/son\s*başvuru|başvuru.*son/i, "basvuru-son"],
  [/sınav\s*yer|yer(ler)?i.*bildir/i, "yer-ilan"],
  [/sınav\s*gün|yarışma\s*gün|^sınav$/i, "sinav"],
  [/sonuç/i, "sonuc"],
];

export function categoriesToText(c: SinavCategory[]) {
  return c.map((k) => [k.title, k.who, k.book ?? "", k.format ?? "", k.prize ?? ""].join(" | ").replace(/( \| )+$/, "")).join("\n");
}

export function textToCategories(t: string): SinavCategory[] {
  return t.split("\n").map((l) => l.trim()).filter(Boolean).slice(0, 12).map((l, i) => {
    const [title, who = "", book, format, prize] = l.split("|").map((s) => s.trim().slice(0, 200));
    return { id: `k${i + 1}`, title, who, book: book || undefined, format: format || undefined, prize: prize || undefined };
  });
}

export function milestonesToText(m: SinavMilestone[]) {
  return m.map((x) => `${x.date}${x.time ? " " + x.time : ""} | ${x.label}`).join("\n");
}

export function textToMilestones(t: string): SinavMilestone[] {
  const out: SinavMilestone[] = [];
  for (const l of t.split("\n").map((s) => s.trim()).filter(Boolean).slice(0, 20)) {
    const m = l.match(/^(\d{4}-\d{2}-\d{2})(?:[ T](\d{1,2}:\d{2}))?\s*\|\s*(.+)$/);
    if (!m) continue;
    const label = m[3].slice(0, 120);
    out.push({ date: m[1], time: m[2], label, kind: KIND_GUESS.find(([re]) => re.test(label))?.[1] ?? "diger" });
  }
  return out.sort((a, b) => a.date.localeCompare(b.date));
}

export function textToList(t: string, max = 12) {
  return t.split("\n").map((s) => s.trim().slice(0, 200)).filter(Boolean).slice(0, max);
}
