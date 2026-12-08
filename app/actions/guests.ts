"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { ownedEvent } from "@/lib/server";
import { guests, type GuestStatus } from "@/lib/repo/guests";
import { parseGuestList } from "@/lib/guest-import";
import { normalizePhone } from "@/lib/util";
import { parseSinav } from "@/lib/sinav";
import type { EventRow } from "@/lib/db";

/** Category ids valid for this event (exam events only). */
function categoryIds(e: EventRow) {
  return e.type === "sinav" ? parseSinav(e.extra_json).categories : [];
}
function cleanCategory(e: EventRow, v: FormDataEntryValue | null) {
  const id = String(v ?? "");
  return categoryIds(e).some((c) => c.id === id) ? id : null;
}

export async function addGuest(eventId: number, fd: FormData) {
  const user = await requireUser();
  const e = ownedEvent(user, eventId);
  const name = String(fd.get("name") ?? "").trim().slice(0, 120);
  if (!name) redirect(`/panel/${eventId}?hata=${encodeURIComponent("Davetli adı boş olamaz.")}#davetliler`);
  guests.add(eventId, {
    name, phone: normalizePhone(String(fd.get("phone") ?? "")), maxPeople: Number(fd.get("max_people")) || 1,
    category: cleanCategory(e, fd.get("category")),
  });
  revalidatePath(`/panel/${eventId}`);
  // Confirmation in the URL: the user sees what happened and the page state is clearly "after the add"
  // (redirecting to the same URL left a window where the old page was still interactive).
  redirect(`/panel/${eventId}?ok=${encodeURIComponent(`${name} eklendi.`)}#davetliler`);
}

export async function importGuests(eventId: number, fd: FormData) {
  const user = await requireUser();
  const e = ownedEvent(user, eventId);
  const cats = categoryIds(e);
  const n = guests.addMany(eventId, parseGuestList(String(fd.get("list") ?? ""), 20, e.type === "sinav" ? cats : undefined));
  revalidatePath(`/panel/${eventId}`);
  redirect(`/panel/${eventId}?ok=${encodeURIComponent(`${n} davetli eklendi.`)}#davetliler`);
}

export async function deleteGuest(eventId: number, guestId: number) {
  const user = await requireUser();
  ownedEvent(user, eventId);
  guests.remove(eventId, guestId);
  revalidatePath(`/panel/${eventId}`);
}

/** Organizer records an answer given by phone / in person. */
export async function setGuestStatus(eventId: number, guestId: number, fd: FormData) {
  const user = await requireUser();
  ownedEvent(user, eventId);
  const status = String(fd.get("status")) as GuestStatus;
  if (!["bekliyor", "katiliyor", "katilmiyor"].includes(status) || !guests.inEvent(eventId, guestId)) return;
  guests.setAnswer(guestId, status, Number(fd.get("count")) || 1);
  revalidatePath(`/panel/${eventId}`);
}

/** Exam events: change a guest's category from the table. */
export async function setGuestCategory(eventId: number, guestId: number, fd: FormData) {
  const user = await requireUser();
  const e = ownedEvent(user, eventId);
  if (!guests.inEvent(eventId, guestId)) return;
  guests.setCategory(guestId, cleanCategory(e, fd.get("category")));
  revalidatePath(`/panel/${eventId}`);
}

/** Sequential send: the organizer sent it outside the WhatsApp link (or confirms it), mark as sent. */
export async function markGuestsSent(eventId: number, guestIds: number[]) {
  const user = await requireUser();
  ownedEvent(user, eventId);
  for (const gid of guestIds.slice(0, 10)) if (guests.inEvent(eventId, gid)) guests.markSent(gid);
  // no revalidatePath: refreshing would reshuffle the queue the organizer is working through
}
