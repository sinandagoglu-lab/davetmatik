"use server";
import { requireUser } from "@/lib/auth";
import { baseUrl, ownedEvent } from "@/lib/server";
import { guests } from "@/lib/repo/guests";
import { templateParams, validPhone } from "@/lib/sendQueue";
import { normalizePhone } from "@/lib/util";
import { isConfigured, sendTemplate, type SendResult } from "@/lib/whatsappApi";
import type { Guest } from "@/lib/db";

/**
 * Automatic sending (WhatsApp Business Cloud API): sends ONE queue item — the guests sharing one
 * number get one template message. The client (components/panel/AutoSend.tsx) loops over the
 * queue with a pause between calls, so there is no long-running server job.
 * Guests are marked sent only on success; failures are recorded in guests.wa_error.
 */
export async function sendQueueItemViaApi(eventId: number, guestIds: number[]): Promise<SendResult> {
  const user = await requireUser();
  const e = ownedEvent(user, eventId);
  if (!isConfigured()) return { ok: false, error: "WhatsApp Business API ayarlanmamış." };

  const ids = [...new Set(guestIds.map(Number))].filter((n) => Number.isInteger(n) && n > 0).slice(0, 10);
  const list = ids.map((id) => guests.inEvent(e.id, id)).filter((g): g is Guest => !!g);
  if (!list.length || list.length !== ids.length) return { ok: false, error: "Davetli bu etkinliğe ait değil." };

  const phone = list[0].phone ? normalizePhone(list[0].phone) : null;
  if (!validPhone(phone)) return { ok: false, error: "Numara geçersiz." };
  if (list.some((g) => !g.phone || normalizePhone(g.phone) !== phone)) return { ok: false, error: "Kişiler aynı numarada değil." };

  const base = await baseUrl();
  const r = await sendTemplate(phone, templateParams(list, (g) => `${base}/d/${e.slug}?k=${g.token}`));
  for (const g of list) {
    if (r.ok) guests.markApiSent(g.id, r.id);
    else if (!r.rateLimited) guests.markApiError(g.id, r.error);
  }
  // no revalidatePath: refreshing would reshuffle the queue the organizer is working through
  return r;
}
