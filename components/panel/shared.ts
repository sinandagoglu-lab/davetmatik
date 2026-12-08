import type { EventRow, Guest } from "@/lib/db";
import { parseSinav, type SinavExtra } from "@/lib/sinav";
import { statusLabels } from "@/lib/util";

export type Labels = ReturnType<typeof statusLabels>;
export const STATUS_CLASS: Record<Guest["status"], string> = { katiliyor: "b-yes", katilmiyor: "b-no", bekliyor: "b-wait" };
export const STATUS_COLOR: Record<Guest["status"], string> = { katiliyor: "var(--green)", katilmiyor: "var(--red)", bekliyor: "#fcd34d" };

export const PANEL_TABS = [
  { id: "davetliler", label: "Davetliler" },
  { id: "hatirlatmalar", label: "Hatırlatmalar" },
  { id: "istatistik", label: "İstatistik" },
] as const;
export type PanelTab = (typeof PANEL_TABS)[number]["id"];

/** Everything the panel tabs need about an event, computed once. */
export type PanelData = {
  e: EventRow;
  all: Guest[];
  sinav: boolean;
  x: SinavExtra | null;
  labels: Labels;
  publicUrl: string;
  yes: Guest[]; no: Guest[]; wait: Guest[]; unsent: Guest[];
};

export function panelData(e: EventRow, all: Guest[], publicUrl: string): PanelData {
  const sinav = e.type === "sinav";
  return {
    e, all, sinav, publicUrl,
    x: sinav ? parseSinav(e.extra_json) : null,
    labels: statusLabels(e.type),
    yes: all.filter((g) => g.status === "katiliyor"),
    no: all.filter((g) => g.status === "katilmiyor"),
    wait: all.filter((g) => g.status === "bekliyor"),
    unsent: all.filter((g) => !g.sent_at && !g.self_registered),
  };
}

/** Panel URL with the given query params (empty values dropped). */
export function panelHref(id: number, params: Record<string, string | undefined | null>, hash = "") {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v) q.set(k, v);
  const s = q.toString();
  return `/panel/${id}${s ? "?" + s : ""}${hash}`;
}

export function when(ts: string | null) {
  if (!ts) return "";
  return new Date(ts.replace(" ", "T") + "Z").toLocaleString("tr-TR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Istanbul" });
}

export function initials(s: string) {
  return s.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]?.toLocaleUpperCase("tr-TR")).join("");
}

export const pct = (n: number, total: number) => (total ? Math.round((n / total) * 100) : 0);

/** Guest list filters shared by the Davetliler tab and the sequential send page. */
export type GuestFilter = { s?: string; kat?: string; q?: string };
export function filterGuests(d: Pick<PanelData, "all" | "sinav" | "x">, f: GuestFilter): Guest[] {
  const cats = d.x?.categories ?? [];
  const filter = f.s ?? "tumu";
  const kat = d.sinav ? f.kat ?? "" : "";
  const q = (f.q ?? "").trim().toLocaleLowerCase("tr-TR");
  const inCat = kat === "yok" ? d.all.filter((g) => !cats.some((c) => c.id === g.category)) : kat ? d.all.filter((g) => g.category === kat) : d.all;
  let list = filter === "tumu" ? inCat : filter === "gonderilmedi" ? inCat.filter((g) => !g.sent_at && !g.self_registered) : inCat.filter((g) => g.status === filter);
  if (q) list = list.filter((g) => (g.name + " " + (g.phone ?? "")).toLocaleLowerCase("tr-TR").includes(q));
  return list;
}
