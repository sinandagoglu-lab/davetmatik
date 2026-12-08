import { currentUser } from "@/lib/auth";
import { events } from "@/lib/repo/events";
import { storage } from "@/lib/storage";

/** Original background photo, only for the owner (used to re-open the editor). */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await currentUser();
  const e = user && events.owned(user.id, Number((await params).id));
  const jpg = e ? storage.readPhoto(e.id) : null;
  if (!jpg) return new Response("Bulunamadı", { status: 404 });
  return new Response(new Uint8Array(jpg), { headers: { "Content-Type": "image/jpeg", "Cache-Control": "private, no-store" } });
}
