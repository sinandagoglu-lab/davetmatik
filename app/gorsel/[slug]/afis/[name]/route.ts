import { events } from "@/lib/repo/events";
import { storage } from "@/lib/storage";

const TYPES = { jpg: "image/jpeg", png: "image/png", webp: "image/webp" } as const;

/** Public category prize poster uploaded by the organiser (shared in WhatsApp groups / link previews). */
export async function GET(_req: Request, { params }: { params: Promise<{ slug: string; name: string }> }) {
  const { slug, name } = await params;
  const e = events.bySlug(slug);
  const data = e ? storage.readPoster(e.id, name) : null;
  if (!data) return new Response("Bulunamadı", { status: 404 });
  const ext = name.split(".").pop() as keyof typeof TYPES;
  return new Response(new Uint8Array(data), {
    headers: { "Content-Type": TYPES[ext] ?? "application/octet-stream", "Cache-Control": "public, max-age=86400, immutable" },
  });
}
