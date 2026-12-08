"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { ownedEvent } from "@/lib/server";
import { events, type EventInput } from "@/lib/repo/events";
import { storage } from "@/lib/storage";
import { EVENT_TYPES, normalizePhone, randomToken, slugify } from "@/lib/util";

function eventFields(fd: FormData): EventInput {
  const s = (k: string, max = 500) => String(fd.get(k) ?? "").trim().slice(0, max) || null;
  const type = EVENT_TYPES[String(fd.get("type"))] ? String(fd.get("type")) : "dugun";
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
  events.update(id, eventFields(fd));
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
