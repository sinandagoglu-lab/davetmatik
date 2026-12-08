import { NextResponse } from "next/server";
import { currentUser } from "@/lib/auth";
import { events } from "@/lib/repo/events";
import { users } from "@/lib/repo/users";
import { storage } from "@/lib/storage";
import { EVENT_TYPES, EXTERNAL_REG_TYPES } from "@/lib/util";
import { milestone, parseSinav } from "@/lib/sinav";

const MAX_IMAGE = 15e6;

async function load(id: string) {
  const user = await currentUser();
  return user ? events.owned(user.id, Number(id)) ?? null : null;
}

/** Data for the design editor. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const e = await load((await params).id);
  if (!e) return NextResponse.json({ error: "Bulunamadı" }, { status: 404 });
  const user = (await currentUser())!;
  // Exam events: read-only extras the editor can print on the design (deadline badge, prizes, organiser)
  const sx = e.type === "sinav" ? parseSinav(e.extra_json) : null;
  return NextResponse.json({
    tourDone: !!users.guide(user)["tur:editor"],
    id: e.id, slug: e.slug, type: e.type, name1: e.name1, name2: e.name2, date: e.date, time: e.time,
    place: e.place, message: e.message, family: e.family,
    design: e.design_json ? JSON.parse(e.design_json) : null,
    photo: e.has_photo ? `/api/etkinlik/${e.id}/foto?v=${Date.now()}` : null,
    ...(sx ? {
      deadline: milestone(sx, "basvuru-son")?.date ?? e.rsvp_deadline,
      organizer: sx.organizer ?? null, prizes: sx.prizes ?? null,
    } : {}),
  });
}

function decodeDataUrl(s: unknown, mime: RegExp): Buffer | null {
  if (typeof s !== "string") return null;
  const m = s.match(/^data:([^;]+);base64,(.+)$/);
  if (!m || !mime.test(m[1])) return null;
  const buf = Buffer.from(m[2], "base64");
  return buf.length > 0 && buf.length <= MAX_IMAGE ? buf : null;
}

/** Save design: rendered PNG, optional background photo, layout JSON and invitation texts. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const e = await load((await params).id);
  if (!e) return NextResponse.json({ error: "Bulunamadı" }, { status: 404 });
  const body = await req.json().catch(() => null);
  if (!body) return NextResponse.json({ error: "Geçersiz istek" }, { status: 400 });

  const png = decodeDataUrl(body.png, /^image\/png$/);
  if (!png) return NextResponse.json({ error: "Görsel kaydedilemedi" }, { status: 400 });
  storage.saveInvitation(e.id, png);

  let hasPhoto = e.has_photo;
  if (body.photo === null) { storage.deletePhoto(e.id); hasPhoto = 0; }
  else if (typeof body.photo === "string" && body.photo.startsWith("data:")) {
    const ph = decodeDataUrl(body.photo, /^image\/(jpeg|png|webp)$/);
    if (ph) { storage.savePhoto(e.id, ph); hasPhoto = 1; }
  }

  const f = body.fields ?? {};
  const str = (v: unknown, max = 500) => (typeof v === "string" ? v.trim().slice(0, max) : "") || null;
  // Types with outside registration (sinav) carry extra data from the event form: the editor can never
  // turn such an event into another type, nor a normal event into one of them.
  const wanted = EVENT_TYPES[f.type] ? f.type : e.type;
  const type = EXTERNAL_REG_TYPES.has(e.type) || EXTERNAL_REG_TYPES.has(wanted) ? e.type : wanted;
  events.saveDesign(e.id, {
    designJson: JSON.stringify(body.design ?? null).slice(0, 200_000), hasPhoto, type,
    name1: str(f.name1, 120) ?? e.name1, name2: EVENT_TYPES[type].two ? str(f.name2, 120) : null,
    date: str(f.date, 10), time: str(f.time, 5), place: str(f.place, 200), message: str(f.message, 1000), family: str(f.family, 200),
  });
  return NextResponse.json({ ok: true });
}
