"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { ownedEvent } from "@/lib/server";
import { events, type EventInput } from "@/lib/repo/events";
import { storage } from "@/lib/storage";
import { EVENT_TYPES, normalizePhone, randomToken, slugify } from "@/lib/util";
import { themeOf } from "@/lib/themes";
import { isEmptySinav, parseSinav, rowsToCategories, rowsToMilestones, textToList, type SinavExtra } from "@/lib/sinav";
import { guests } from "@/lib/repo/guests";

function safeUrl(v: string | null) {
  if (!v) return null;
  try { const u = new URL(v.includes("://") ? v : "https://" + v); return /^https?:$/.test(u.protocol) ? u.toString() : null; }
  catch { return null; }
}

function sinavExtra(fd: FormData): SinavExtra {
  const t = (k: string) => String(fd.get(k) ?? "");
  const x: SinavExtra = {
    organizer: t("sx_organizer").trim().slice(0, 120) || undefined,
    prizes: t("sx_prizes").trim().slice(0, 300) || undefined,
    rulesUrl: safeUrl(t("sx_rules").trim()) ?? undefined,
    categories: rowsToCategories(t),
    milestones: rowsToMilestones(t),
    checklist: textToList(t("sx_checklist")),
    examDay: textToList(t("sx_examday")),
  };
  return x;
}

function eventFields(fd: FormData): EventInput {
  const s = (k: string, max = 500) => String(fd.get(k) ?? "").trim().slice(0, max) || null;
  const type = EVENT_TYPES[String(fd.get("type"))] ? String(fd.get("type")) : "dugun";
  const x = sinavExtra(fd);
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
    extra_json: type === "sinav" || !isEmptySinav(x) ? JSON.stringify(x) : null,
  };
}

export async function createEvent(fd: FormData) {
  const user = await requireUser();
  const f = eventFields(fd);
  if (!f.name1) redirect(`/panel/yeni?hata=${encodeURIComponent("İsim alanı boş olamaz.")}`);
  const suffix = randomToken(3).toLowerCase().replace(/[^a-z0-9]/g, "x");
  const id = events.create(user.id, `${slugify([f.name1, f.name2].filter(Boolean).join(" "))}-${suffix}`, f);
  redirect(`/panel/${id}/tasarim?yeni=1`);
}

export async function updateEvent(id: number, fd: FormData) {
  const user = await requireUser();
  ownedEvent(user, id);
  const f = eventFields(fd);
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
