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

// ---------- Row-based form format (event form: one mini-card per category / date) ----------
export const MAX_CATEGORIES = 8;
export const MAX_MILESTONES = 10;
export const MILESTONE_KINDS: { id: NonNullable<SinavMilestone["kind"]>; label: string }[] = [
  { id: "basvuru-son", label: "Son başvuru" },
  { id: "yer-ilan", label: "Sınav yerleri ilanı" },
  { id: "sinav", label: "Sınav günü" },
  { id: "sonuc", label: "Sonuç" },
  { id: "diger", label: "Diğer" },
];

type Get = (key: string) => string;
const clip = (v: string, n = 200) => v.trim().slice(0, n);

/**
 * Read cat_{i}_title/who/book/format/prize(/id) rows; rows without a title are dropped.
 * Ids are STABLE: a row that carries an existing id (hidden cat_{i}_id) keeps it, so deleting
 * category 2 does not silently move guests of category 3 into "category 2". New rows get the
 * next free id (k{max+1}). Guests whose category disappeared are cleared by updateEvent.
 */
export function rowsToCategories(get: Get): SinavCategory[] {
  const rows: { id: string | null; c: Omit<SinavCategory, "id"> }[] = [];
  const used = new Set<string>();
  for (let i = 0; i < MAX_CATEGORIES; i++) {
    const title = clip(get(`cat_${i}_title`), 80);
    if (!title) continue;
    const opt = (k: string) => clip(get(`cat_${i}_${k}`)) || undefined;
    const want = clip(get(`cat_${i}_id`), 8);
    const id = /^k\d{1,3}$/.test(want) && !used.has(want) ? want : null;
    if (id) used.add(id);
    rows.push({ id, c: { title, who: clip(get(`cat_${i}_who`)), book: opt("book"), format: opt("format"), prize: opt("prize") } });
  }
  let next = Math.max(0, ...[...used].map((id) => Number(id.slice(1))));
  return rows.map(({ id, c }) => ({ id: id ?? `k${++next}`, ...c }));
}

/** True when the exam data holds nothing worth keeping (used when the event is not an exam). */
export function isEmptySinav(x: SinavExtra) {
  return !x.organizer && !x.prizes && !x.rulesUrl && !x.categories.length && !x.milestones.length && !x.checklist.length && !x.examDay.length;
}

/** Read ms_{i}_date/time/label/kind rows; rows without a valid date are dropped; sorted by date. */
export function rowsToMilestones(get: Get): SinavMilestone[] {
  const out: SinavMilestone[] = [];
  for (let i = 0; i < MAX_MILESTONES; i++) {
    const date = clip(get(`ms_${i}_date`), 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) continue;
    const time = clip(get(`ms_${i}_time`), 5);
    const kindIn = get(`ms_${i}_kind`);
    const label = clip(get(`ms_${i}_label`), 120) || (MILESTONE_KINDS.find((k) => k.id === kindIn)?.label ?? "Tarih");
    const kind = MILESTONE_KINDS.some((k) => k.id === kindIn) ? (kindIn as SinavMilestone["kind"])
      : KIND_GUESS.find(([re]) => re.test(label))?.[1] ?? "diger";
    out.push({ date, time: /^\d{1,2}:\d{2}$/.test(time) ? time : undefined, label, kind });
  }
  return out.sort((a, b) => a.date.localeCompare(b.date));
}
