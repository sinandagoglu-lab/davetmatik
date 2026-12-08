"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { ownedEvent } from "@/lib/server";
import { events, type EventInput } from "@/lib/repo/events";
import { storage } from "@/lib/storage";
import { EVENT_TYPES, normalizePhone, randomToken, slugify } from "@/lib/util";
import { themeOf } from "@/lib/themes";
import { isEmptySinav, isOwnPosterUrl, parseSinav, rowsToCategories, rowsToMilestones, textToList, textToPrizeTables, type SinavExtra, type SinavPoster } from "@/lib/sinav";
import { imageExt } from "@/lib/storage";
import { guests } from "@/lib/repo/guests";

function safeUrl(v: string | null) {
  if (!v) return null;
  try { const u = new URL(v.includes("://") ? v : "https://" + v); return /^https?:$/.test(u.protocol) ? u.toString() : null; }
  catch { return null; }
}

const MAX_POSTERS = 4;
const MAX_POSTER_BYTES = 6 * 1024 * 1024;

/** Posters the form sends back for row i (existing ones, minus those ticked for removal). */
function keptPosters(fd: FormData, i: number, slug: string): SinavPoster[] {
  const del = new Set(fd.getAll(`cat_${i}_poster_del`).map(String));
  const out: SinavPoster[] = [];
  for (const raw of fd.getAll(`cat_${i}_poster`).map(String)) {
    try {
      const p = JSON.parse(raw) as SinavPoster;
      if (!p || typeof p.src !== "string" || !isOwnPosterUrl(p.src, slug) || del.has(p.src)) continue;
      out.push({ src: p.src, thumb: typeof p.thumb === "string" && isOwnPosterUrl(p.thumb, slug) ? p.thumb : undefined,
        label: typeof p.label === "string" ? p.label.slice(0, 40) : undefined });
    } catch { /* ignore tampered values */ }
  }
  return out.slice(0, MAX_POSTERS);
}

type PendingUpload = { row: number; posters: SinavPoster[]; files: File[]; label?: string };

function sinavExtra(fd: FormData, slug = ""): SinavExtra & { _uploads?: PendingUpload[] } {
  const t = (k: string) => String(fd.get(k) ?? "");
  const uploads: PendingUpload[] = [];
  const x: SinavExtra = {
    organizer: t("sx_organizer").trim().slice(0, 120) || undefined,
    prizes: t("sx_prizes").trim().slice(0, 300) || undefined,
    rulesUrl: safeUrl(t("sx_rules").trim()) ?? undefined,
    categories: rowsToCategories(t, (i) => {
      const posters = keptPosters(fd, i, slug);
      const files = fd.getAll(`cat_${i}_poster_new`).filter((f): f is File => f instanceof File && f.size > 0);
      if (files.length) uploads.push({ row: i, posters, files, label: t(`cat_${i}_poster_label`).trim().slice(0, 40) || undefined });
      const prizeTables = textToPrizeTables(t(`cat_${i}_prizes`));
      return { posters, prizeTables: prizeTables.length ? prizeTables : undefined };
    }),
    milestones: rowsToMilestones(t),
    checklist: textToList(t("sx_checklist")),
    examDay: textToList(t("sx_examday")),
  };
  return Object.assign(x, { _uploads: uploads });
}

/** Store uploaded posters (validated by content), add them to their category, drop removed files. */
async function savePosters(eventId: number, slug: string, x: ReturnType<typeof sinavExtra>, before?: SinavExtra) {
  for (const u of x._uploads ?? []) {
    const cat = x.categories.find((c) => c.posters === u.posters);
    if (!cat) continue;
    for (const f of u.files) {
      if (u.posters.length >= MAX_POSTERS || f.size > MAX_POSTER_BYTES) continue;
      const buf = Buffer.from(await f.arrayBuffer());
      const ext = imageExt(buf);
      if (!ext) continue;
      const base = `${cat.id}-${randomToken(4).toLowerCase().replace(/[^a-z0-9]/g, "x")}`;
      storage.savePoster(eventId, `${base}.${ext}`, buf);
      const poster: SinavPoster = { src: `/gorsel/${slug}/afis/${base}.${ext}`, label: u.label };
      try { // small copy for cards and WhatsApp link previews (they want < ~300 KB)
        const sharp = (await import("sharp")).default;
        storage.savePoster(eventId, `${base}-k.jpg`, await sharp(buf).resize({ width: 600, withoutEnlargement: true }).jpeg({ quality: 72 }).toBuffer());
        poster.thumb = `/gorsel/${slug}/afis/${base}-k.jpg`;
      } catch { /* thumbnail is optional */ }
      u.posters.push(poster);
    }
  }
  // delete uploaded files that are no longer referenced
  const keep = new Set(x.categories.flatMap((c) => (c.posters ?? []).flatMap((p) => [p.src, p.thumb])));
  for (const c of before?.categories ?? []) for (const p of c.posters ?? []) for (const src of [p.src, p.thumb]) {
    const name = src?.startsWith(`/gorsel/${slug}/afis/`) ? src.split("/").pop() : undefined;
    if (name && !keep.has(src)) storage.deletePoster(eventId, name);
  }
  delete x._uploads;
}

function eventFields(fd: FormData, slug: string): EventInput & { _x: ReturnType<typeof sinavExtra> } {
  const s = (k: string, max = 500) => String(fd.get(k) ?? "").trim().slice(0, max) || null;
  const type = EVENT_TYPES[String(fd.get("type"))] ? String(fd.get("type")) : "dugun";
  const x = sinavExtra(fd, slug);
  return {
    type,
    name1: s("name1", 120) ?? "",
    name2: EVENT_TYPES[type].two ? s("name2", 120) : null,
    date: s("date", 10), time: s("time", 5), place: s("place", 200), address: s("address", 300),
    message: s("message", 1000) ?? EVENT_TYPES[type].msg,
    family: s("family", 200),
    client_name: s("client_name", 120),
    client_phone: normalizePhone(s("client_phone", 30)),
    open_rsvp: fd.get("open_rsvp") ? 1 : 0,
    rsvp_deadline: s("rsvp_deadline", 10),
    theme: themeOf(s("theme", 20)).id,
    // The exam section is always in the form (hidden by CSS for other types), so exam data is kept
    // when the type is switched away and back (e.g. sinav → dugun → sinav) instead of being lost.
    external_url: safeUrl(s("external_url", 500)),
    extra_json: null, // filled in by finishExtra() once uploads are stored
    _x: x,
  };
}

function extraJson(type: string, x: SinavExtra) {
  return type === "sinav" || !isEmptySinav(x) ? JSON.stringify(x) : null;
}

export async function createEvent(fd: FormData) {
  const user = await requireUser();
  const name1 = String(fd.get("name1") ?? "").trim().slice(0, 120);
  if (!name1) redirect(`/panel/yeni?hata=${encodeURIComponent("İsim alanı boş olamaz.")}`);
  const suffix = randomToken(3).toLowerCase().replace(/[^a-z0-9]/g, "x");
  const name2 = String(fd.get("name2") ?? "").trim().slice(0, 120);
  const slug = `${slugify([name1, EVENT_TYPES[String(fd.get("type"))]?.two ? name2 : ""].filter(Boolean).join(" "))}-${suffix}`;
  const f = eventFields(fd, slug);
  const id = events.create(user.id, slug, { ...f, extra_json: extraJson(f.type, f._x) });
  if (f._x._uploads?.length) { await savePosters(id, slug, f._x); events.setExtra(id, extraJson(f.type, f._x)); }
  redirect(`/panel/${id}/tasarim?yeni=1`);
}

export async function updateEvent(id: number, fd: FormData) {
  const user = await requireUser();
  const e = ownedEvent(user, id);
  const f = eventFields(fd, e.slug);
  await savePosters(id, e.slug, f._x, parseSinav(e.extra_json));
  f.extra_json = extraJson(f.type, f._x);
  events.update(id, f);
  // Guests must never point to a deleted category (ids are stable, see rowsToCategories).
  if (f.type === "sinav") guests.pruneCategories(id, parseSinav(f.extra_json).categories.map((c) => c.id));
  revalidatePath(`/panel/${id}`);
  redirect(`/panel/${id}?ok=${encodeURIComponent("Etkinlik bilgileri kaydedildi.")}`);
}

export async function deleteEvent(id: number) {
  const user = await requireUser();
  ownedEvent(user, id);
  events.remove(id);
  storage.deleteEventFiles(id);
  redirect("/panel");
}
