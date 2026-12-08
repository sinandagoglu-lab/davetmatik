import { catColor, catIndex } from "@/lib/catColors";
import type { SinavExtra } from "@/lib/sinav";

/** Position of a category in the event's list (drives its colour), -1 if unknown. */
export function catPos(x: SinavExtra | null, id: string | null | undefined) {
  if (!x || !id) return -1;
  const i = x.categories.findIndex((c) => c.id === id);
  return i >= 0 ? i : catIndex(id);
}

/** Coloured number badge + short audience label, e.g. [2] Ortaokul. */
export function CatChip({ x, id, compact = false }: { x: SinavExtra | null; id: string | null | undefined; compact?: boolean }) {
  const i = catPos(x, id);
  if (i < 0) return <span className="cat-chip none">Kategori yok</span>;
  const c = catColor(i);
  const cat = x?.categories[i];
  return (
    <span className="cat-chip" style={{ color: c.fg, background: c.bg }} title={cat ? `${cat.title} · ${cat.who}` : undefined}>
      <b style={{ background: c.ring }}>{i + 1}</b>{!compact && c.label}
    </span>
  );
}

/** Status chip with a coloured dot (uses .badge colours from globals.css). */
export function StatusChip({ status, label, extra }: { status: "bekliyor" | "katiliyor" | "katilmiyor"; label: string; extra?: string }) {
  const cls = status === "katiliyor" ? "b-yes" : status === "katilmiyor" ? "b-no" : "b-wait";
  return <span className={`badge ${cls}`}>{label}{extra}</span>;
}
