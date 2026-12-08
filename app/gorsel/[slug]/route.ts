import { events } from "@/lib/repo/events";
import { storage } from "@/lib/storage";

/** Public invitation image (also used for link previews on WhatsApp). */
export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const e = events.bySlug((await params).slug);
  const png = e?.has_image ? storage.readInvitation(e.id) : null;
  if (!png) return new Response("Bulunamadı", { status: 404 });
  return new Response(new Uint8Array(png), { headers: { "Content-Type": "image/png", "Cache-Control": "public, max-age=60" } });
}
