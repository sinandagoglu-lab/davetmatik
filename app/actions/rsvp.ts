"use server";
import { redirect } from "next/navigation";
import type { EventRow } from "@/lib/db";
import { events } from "@/lib/repo/events";
import { guests, type GuestStatus } from "@/lib/repo/guests";
import { normalizePhone } from "@/lib/util";

function closed(e: EventRow) {
  return !!e.rsvp_deadline && new Date(e.rsvp_deadline + "T23:59:59") < new Date();
}
function answer(fd: FormData): { status: GuestStatus; count: number; note: string | null } {
  const status: GuestStatus = fd.get("status") === "katilmiyor" ? "katilmiyor" : "katiliyor";
  return {
    status,
    count: status === "katiliyor" ? Math.max(1, Number(fd.get("count")) || 1) : 0,
    note: String(fd.get("note") ?? "").trim().slice(0, 500) || null,
  };
}

/** Personal invitation: guest answers through their own link. */
export async function respond(token: string, fd: FormData) {
  const g = guests.byToken(token);
  const e = g && events.byId(g.event_id);
  if (!g || !e) redirect("/");
  if (closed(e)) redirect(`/d/${e.slug}?k=${token}&kapali=1#lcv`);
  const a = answer(fd);
  guests.setAnswer(g.id, a.status, Math.min(g.max_people, a.count), a.note);
  redirect(`/d/${e.slug}?k=${token}&tesekkur=1#lcv`);
}

/** Open invitation (e.g. shared in a group): visitor registers themself. */
export async function openRespond(slug: string, fd: FormData) {
  const e = events.bySlug(slug);
  if (!e || !e.open_rsvp) redirect("/");
  if (closed(e)) redirect(`/d/${slug}?kapali=1#lcv`);
  const name = String(fd.get("name") ?? "").trim().slice(0, 120);
  if (!name) redirect(`/d/${slug}?hata=${encodeURIComponent("Lütfen adınızı yazın.")}#lcv`);
  const token = guests.selfRegister(e.id, { name, phone: normalizePhone(String(fd.get("phone") ?? "")), ...answer(fd) });
  redirect(`/d/${slug}?k=${token}&tesekkur=1#lcv`);
}
