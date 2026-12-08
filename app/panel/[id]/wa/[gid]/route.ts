import { NextResponse } from "next/server";
import { currentUser } from "@/lib/auth";
import { events } from "@/lib/repo/events";
import { guests } from "@/lib/repo/guests";
import { baseUrl } from "@/lib/server";
import { inviteMessage } from "@/lib/util";

/** Marks the guest as "sent" and forwards to WhatsApp with a personalised message. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string; gid: string }> }) {
  const user = await currentUser();
  const { id, gid } = await params;
  const base = await baseUrl();
  if (!user) return NextResponse.redirect(`${base}/giris`);
  const e = events.owned(user.id, Number(id));
  const g = e && guests.inEvent(e.id, Number(gid));
  if (!e || !g || !g.phone) return NextResponse.redirect(`${base}/panel/${id}`);
  guests.markSent(g.id);
  const text = inviteMessage(e, g.name, `${base}/d/${e.slug}?k=${g.token}`);
  return NextResponse.redirect(`https://wa.me/${g.phone}?text=${encodeURIComponent(text)}`);
}
