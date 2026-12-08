import { NextResponse } from "next/server";
import { currentUser } from "@/lib/auth";
import { events } from "@/lib/repo/events";
import { guests } from "@/lib/repo/guests";
import { baseUrl } from "@/lib/server";
import { remindersFor } from "@/lib/reminders";
import { composeMessage } from "@/lib/sendQueue";
import type { Guest } from "@/lib/db";

/**
 * Marks the guest(s) as "sent" and forwards to WhatsApp with a personalised message.
 * `?h=<reminder id>` sends that reminder's text (lib/reminders.ts) instead of the invitation.
 * `?ek=12,13` adds other guests of this event who share the same number (one combined message).
 * Reminder sends also update sent_at (no per-reminder log; see sentFor() in lib/reminders.ts).
 */
export async function GET(req: Request, { params }: { params: Promise<{ id: string; gid: string }> }) {
  const user = await currentUser();
  const { id, gid } = await params;
  const base = await baseUrl();
  if (!user) return NextResponse.redirect(`${base}/giris`);
  const e = events.owned(user.id, Number(id));
  const g = e && guests.inEvent(e.id, Number(gid));
  if (!e || !g || !g.phone) return NextResponse.redirect(`${base}/panel/${id}`);
  const sp = new URL(req.url).searchParams;
  const extra = (sp.get("ek") ?? "").split(",").map(Number).filter((n) => n > 0 && n !== g.id).slice(0, 10)
    .map((n) => guests.inEvent(e.id, n)).filter((x): x is Guest => !!x);
  const h = sp.get("h");
  const reminder = h ? remindersFor(e, new Date()).find((r) => r.id === h) : undefined;
  const all = [g, ...extra];
  for (const x of all) guests.markSent(x.id);
  const text = composeMessage(e, all, (x) => `${base}/d/${e.slug}?k=${x.token}`, reminder);
  return NextResponse.redirect(`https://wa.me/${g.phone}?text=${encodeURIComponent(text)}`);
}
