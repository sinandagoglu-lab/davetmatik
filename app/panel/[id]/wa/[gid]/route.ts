import { NextResponse } from "next/server";
import { currentUser } from "@/lib/auth";
import { events } from "@/lib/repo/events";
import { guests } from "@/lib/repo/guests";
import { baseUrl } from "@/lib/server";
import { inviteMessage } from "@/lib/util";
import { remindersFor } from "@/lib/reminders";

/**
 * Marks the guest as "sent" and forwards to WhatsApp with a personalised message.
 * `?h=<reminder id>` sends that reminder's text (lib/reminders.ts) instead of the invitation.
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
  const link = `${base}/d/${e.slug}?k=${g.token}`;
  const h = new URL(req.url).searchParams.get("h");
  const reminder = h ? remindersFor(e, new Date()).find((r) => r.id === h) : undefined;
  guests.markSent(g.id);
  const text = reminder ? reminder.message(g.name, link, g) : inviteMessage(e, g.name, link);
  return NextResponse.redirect(`https://wa.me/${g.phone}?text=${encodeURIComponent(text)}`);
}
