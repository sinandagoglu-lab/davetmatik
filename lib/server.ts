import "server-only";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import type { EventRow, User } from "./db";
import { events } from "./repo/events";

export async function baseUrl() {
  if (process.env.PUBLIC_BASE_URL) return process.env.PUBLIC_BASE_URL.replace(/\/$/, "");
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

/** Load an event that belongs to the user, or 404. */
export function ownedEvent(user: User, id: number | string): EventRow {
  const e = events.owned(user.id, Number(id));
  if (!e) notFound();
  return e;
}
