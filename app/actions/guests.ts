"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { ownedEvent } from "@/lib/server";
import { guests, type GuestStatus } from "@/lib/repo/guests";
import { parseGuestList } from "@/lib/guest-import";
import { normalizePhone } from "@/lib/util";

export async function addGuest(eventId: number, fd: FormData) {
  const user = await requireUser();
  ownedEvent(user, eventId);
  const name = String(fd.get("name") ?? "").trim().slice(0, 120);
  if (!name) redirect(`/panel/${eventId}?hata=${encodeURIComponent("Davetli adı boş olamaz.")}#davetliler`);
  guests.add(eventId, { name, phone: normalizePhone(String(fd.get("phone") ?? "")), maxPeople: Number(fd.get("max_people")) });
  revalidatePath(`/panel/${eventId}`);
  redirect(`/panel/${eventId}#davetliler`);
}

export async function importGuests(eventId: number, fd: FormData) {
  const user = await requireUser();
  ownedEvent(user, eventId);
  const n = guests.addMany(eventId, parseGuestList(String(fd.get("list") ?? "")));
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
