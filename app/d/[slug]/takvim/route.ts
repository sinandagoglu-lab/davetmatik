import { events } from "@/lib/repo/events";
import { eventNames, eventTitle } from "@/lib/util";

/** .ics file so guests can add the event to their phone calendar. */
export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const e = events.bySlug(slug);
  if (!e || !e.date) return new Response("Bulunamadı", { status: 404 });
  const d = e.date.replace(/-/g, "");
  const [hh, mm] = (e.time ?? "").split(":");
  const start = e.time ? `${d}T${hh}${mm}00` : d;
  const endDate = e.time ? (() => {
    const dt = new Date(`${e.date}T${e.time}:00`); dt.setHours(dt.getHours() + 4);
    const p = (n: number) => String(n).padStart(2, "0");
    return `${dt.getFullYear()}${p(dt.getMonth() + 1)}${p(dt.getDate())}T${p(dt.getHours())}${p(dt.getMinutes())}00`;
  })() : null;
  const esc = (s: string) => s.replace(/[\;,]/g, (c) => "\\" + c).replace(/\n/g, "\\n");
  const ics = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Davetmatik//TR", "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    `UID:${e.slug}@davetmatik`,
    `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, "").slice(0, 15)}Z`,
    e.time ? `DTSTART;TZID=Europe/Istanbul:${start}` : `DTSTART;VALUE=DATE:${start}`,
    ...(endDate ? [`DTEND;TZID=Europe/Istanbul:${endDate}`] : []),
    `SUMMARY:${esc(`${eventNames(e)} – ${eventTitle(e)}`)}`,
    ...(e.place || e.address ? [`LOCATION:${esc([e.place, e.address].filter(Boolean).join(", "))}`] : []),
    ...(e.message ? [`DESCRIPTION:${esc(e.message)}`] : []),
    "END:VEVENT", "END:VCALENDAR",
  ].join("\r\n");
  return new Response(ics, {
    headers: { "Content-Type": "text/calendar; charset=utf-8", "Content-Disposition": `attachment; filename="${e.slug}.ics"` },
  });
}
