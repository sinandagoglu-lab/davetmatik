import { currentUser } from "@/lib/auth";
import { events } from "@/lib/repo/events";
import { guests } from "@/lib/repo/guests";
import { baseUrl } from "@/lib/server";
import { formatPhone, slugify, statusLabels } from "@/lib/util";
import { categoryTitle, parseSinav } from "@/lib/sinav";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await currentUser();
  if (!user) return new Response("Yetkisiz", { status: 401 });
  const { id } = await params;
  const e = events.owned(user.id, Number(id));
  if (!e) return new Response("Bulunamadı", { status: 404 });
  const gs = guests.list(e.id);
  const base = await baseUrl();
  const esc = (v: unknown) => {
    let s = String(v ?? "");
    if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; // guard against spreadsheet formula injection
    return `"${s.replace(/"/g, '""')}"`;
  };
  const label = statusLabels(e.type);
  const link = (token: string) => `${base}/d/${e.slug}?k=${token}`;
  let head: string[], lines: string[];
  if (e.type === "sinav") {
    // Exam events: category instead of people counts. Personal link stays the last column.
    const x = parseSinav(e.extra_json);
    head = ["Davetli", "Telefon", "Kategori", "Durum", "Not", "Gönderildi", "Açtı", "Durum tarihi", "Kişisel link"];
    lines = gs.map((g) => [g.name, formatPhone(g.phone), categoryTitle(x, g.category) ?? "", label[g.status], g.note, g.sent_at, g.viewed_at, g.responded_at, link(g.token)].map(esc).join(";"));
  } else {
    head = ["Davetli", "Telefon", "Davet edilen kişi", "Durum", "Gelecek kişi", "Not", "Gönderildi", "Açtı", "Cevap tarihi", "Kişisel link"];
    lines = gs.map((g) => [g.name, formatPhone(g.phone), g.max_people, label[g.status], g.attending_count, g.note, g.sent_at, g.viewed_at, g.responded_at, link(g.token)].map(esc).join(";"));
  }
  // BOM + semicolons so Turkish Excel opens it with correct characters and columns.
  const body = "﻿" + [head.map(esc).join(";"), ...lines].join("\r\n");
  return new Response(body, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="davetliler-${slugify(e.name1)}.csv"`,
    },
  });
}
