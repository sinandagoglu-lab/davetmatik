import { events } from "@/lib/repo/events";
import { eventNames, eventTitle } from "@/lib/util";
import { milestone, parseSinav, type SinavMilestone } from "@/lib/sinav";

const esc = (s: string) => s.replace(/[\;,]/g, (c) => "\\" + c).replace(/\n/g, "\\n");

/** Exam events: calendar entry for one milestone (timed when it has a time, else all-day) (e.g. ?olay=basvuru-son), with an alarm the day before. */
function milestoneIcs(slug: string, title: string, url: string | null, m: SinavMilestone) {
  const d = m.date.replace(/-/g, "");
  const next = new Date(m.date + "T12:00:00"); next.setDate(next.getDate() + 1);
  const p = (n: number) => String(n).padStart(2, "0");
  const end = `${next.getFullYear()}${p(next.getMonth() + 1)}${p(next.getDate())}`;
  return [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Davetmatik//TR", "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    `UID:${slug}-${m.kind ?? "tarih"}@davetmatik`,
    `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, "").slice(0, 15)}Z`,
    // With a time (e.g. "Sınav günü 11:00") the entry is timed (2 h), otherwise all-day.
    ...(m.time && /^\d{1,2}:\d{2}$/.test(m.time)
      ? (() => {
        const [hh, mm] = m.time.split(":").map(Number);
        return [`DTSTART;TZID=Europe/Istanbul:${d}T${p(hh)}${p(mm)}00`, `DTEND;TZID=Europe/Istanbul:${d}T${p(Math.min(hh + 2, 23))}${p(mm)}00`];
      })()
      : [`DTSTART;VALUE=DATE:${d}`, `DTEND;VALUE=DATE:${end}`]),
    `SUMMARY:${esc(`${m.label} – ${title}`)}`,
    ...(url ? [`DESCRIPTION:${esc(`Başvuru formu: ${url}`)}`, `URL:${url}`] : []),
    "BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${esc(m.label)}`, "TRIGGER:-PT15H", "END:VALARM",
    "END:VEVENT", "END:VCALENDAR",
  ].join("\r\n");
}

/** .ics file so guests can add the event to their phone calendar. */
export async function GET(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const e = events.bySlug(slug);
  // Exam events: the plain link (no ?olay=) adds the "Sınav günü" milestone when there is one,
  // so the calendar entry matches the countdown on the invitation page.
  const kind = new URL(req.url).searchParams.get("olay")
    ?? (e?.type === "sinav" && milestone(parseSinav(e.extra_json), "sinav") ? "sinav" : null);
  if (e && kind && e.type === "sinav") {
    const m = milestone(parseSinav(e.extra_json), kind as NonNullable<SinavMilestone["kind"]>);
    if (!m) return new Response("Bulunamadı", { status: 404 });
    return new Response(milestoneIcs(e.slug, e.name1, e.external_url, m), {
      headers: { "Content-Type": "text/calendar; charset=utf-8", "Content-Disposition": `attachment; filename="${e.slug}-${kind}.ics"` },
    });
  }
  if (!e || !e.date) return new Response("Bulunamadı", { status: 404 });
  const d = e.date.replace(/-/g, "");
  const [hh, mm] = (e.time ?? "").split(":");
  const start = e.time ? `${d}T${hh}${mm}00` : d;
  const endDate = e.time ? (() => {
    const dt = new Date(`${e.date}T${e.time}:00`); dt.setHours(dt.getHours() + 4);
    const p = (n: number) => String(n).padStart(2, "0");
    return `${dt.getFullYear()}${p(dt.getMonth() + 1)}${p(dt.getDate())}T${p(dt.getHours())}${p(dt.getMinutes())}00`;
  })() : null;
  const ics = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Davetmatik//TR", "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    `UID:${e.slug}@davetmatik`,
    `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, "").slice(0, 15)}Z`,
    e.time ? `DTSTART;TZID=Europe/Istanbul:${start}` : `DTSTART;VALUE=DATE:${start}`,
    ...(endDate ? [`DTEND;TZID=Europe/Istanbul:${endDate}`] : []),
    `SUMMARY:${esc(e.type === "sinav" ? `${e.name1} – Sınav` : `${eventNames(e)} – ${eventTitle(e)}`)}`,
    ...(e.place || e.address ? [`LOCATION:${esc([e.place, e.address].filter(Boolean).join(", "))}`] : []),
    ...(e.message ? [`DESCRIPTION:${esc(e.message)}`] : []),
    "END:VEVENT", "END:VCALENDAR",
  ].join("\r\n");
  return new Response(ics, {
    headers: { "Content-Type": "text/calendar; charset=utf-8", "Content-Disposition": `attachment; filename="${e.slug}.ics"` },
  });
}
