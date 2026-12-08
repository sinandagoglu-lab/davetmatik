import type { EventRow } from "@/lib/db";
import { milestone, parseSinav, type SinavExtra, type SinavMilestone } from "@/lib/sinav";
import { daysUntil } from "@/lib/util";

/** Everything the exam invitation needs, derived once from the event row. */
export type SinavView = {
  x: SinavExtra;
  /** Last day to apply ("basvuru-son" milestone, falling back to the RSVP deadline) */
  deadline: { date: string; time?: string } | null;
  /** Exam day ("sinav" milestone, falling back to the event date/time) */
  exam: { date: string; time?: string } | null;
  result?: SinavMilestone;
  deadlineDays: number | null;
  examDays: number | null;
  /** The outside application form no longer accepts applications */
  applicationsClosed: boolean;
  /** Host name of the outside form, shown under the CTA */
  host: string | null;
};

export function sinavView(e: EventRow): SinavView {
  const x = parseSinav(e.extra_json);
  const son = milestone(x, "basvuru-son");
  const sin = milestone(x, "sinav");
  const deadline = son ? { date: son.date, time: son.time } : e.rsvp_deadline ? { date: e.rsvp_deadline } : null;
  const exam = sin ? { date: sin.date, time: sin.time } : e.date ? { date: e.date, time: e.time ?? undefined } : null;
  const deadlineDays = deadline ? daysUntil(deadline.date) : null;
  let host: string | null = null;
  try { host = e.external_url ? new URL(e.external_url).hostname.replace(/^www\./, "") : null; } catch { host = null; }
  return {
    x, deadline, exam, result: milestone(x, "sonuc"),
    deadlineDays, examDays: exam ? daysUntil(exam.date) : null,
    applicationsClosed: deadlineDays !== null && deadlineDays < 0,
    host,
  };
}

/** "22 Ocak 2027" (no weekday) */
export function shortDate(d: string | null | undefined) {
  if (!d) return "";
  const dt = new Date(d + "T12:00:00");
  return isNaN(dt.getTime()) ? d : dt.toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric" });
}

/** "14 Şubat 2027, 11:00" */
export function dateTime(d: { date: string; time?: string } | null) {
  return d ? `${shortDate(d.date)}${d.time ? `, ${d.time}` : ""}` : "";
}

export type TimelineItem = SinavMilestone & { state: "past" | "next" | "upcoming"; days: number | null };

/** Milestones in date order with past / next / upcoming state. */
export function timeline(x: SinavExtra): TimelineItem[] {
  let nextSeen = false;
  return [...x.milestones].sort((a, b) => (a.date + (a.time ?? "")).localeCompare(b.date + (b.time ?? ""))).map((m) => {
    const days = daysUntil(m.date);
    let state: TimelineItem["state"] = "upcoming";
    if (days !== null && days < 0) state = "past";
    else if (!nextSeen) { state = "next"; nextSeen = true; }
    return { ...m, state, days };
  });
}

/** "45 gün kaldı" / "Bugün" / "Yarın" */
export function daysLeft(days: number | null) {
  if (days === null) return "";
  if (days === 0) return "Bugün";
  if (days === 1) return "Yarın";
  return days > 0 ? `${days} gün kaldı` : "";
}
