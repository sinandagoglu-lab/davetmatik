import { Download, Images, Send } from "lucide-react";
import { CopyButton } from "@/components/ClientBits";
import { formatDate } from "@/lib/util";
import { milestone, prizeTotal, type SinavCategory } from "@/lib/sinav";
import { catColor } from "@/lib/catColors";
import { CatChip } from "./CatChip";
import type { PanelData } from "./shared";

/** WhatsApp group text for one category: link opens the invitation on that category's prizes. */
export function groupMessage(d: PanelData, c: SinavCategory) {
  const x = d.x!;
  const son = milestone(x, "basvuru-son");
  const sinav = milestone(x, "sinav");
  const link = `${d.publicUrl}?kat=${c.id}#odul-${c.id}`;
  return [
    `📣 ${d.e.name1}`,
    `${c.title} — ${c.who}`,
    "",
    c.prize && `🏆 Ödüller: ${c.prize}`,
    c.book && `📚 Okunacak kitap: ${c.book}`,
    son && `⏳ Son başvuru: ${formatDate(son.date)}`,
    sinav && `📝 Sınav: ${formatDate(sinav.date)}${sinav.time ? " " + sinav.time : ""}`,
    "",
    "Ödül afişi, ödül listesi ve başvuru bilgileri:",
    link,
  ].filter((l): l is string => typeof l === "string").join("\n").replace(/\n{3,}/g, "\n\n");
}

/**
 * "Gruplara göre paylaş": each category's prize poster(s) + a ready WhatsApp group text.
 * WhatsApp can't attach an image from a link, so the organiser downloads the poster and
 * sends it with the text; the link itself also previews that category's poster.
 */
export default function PosterShare({ d }: { d: PanelData }) {
  const cats = d.x?.categories ?? [];
  if (!cats.some((c) => c.posters?.length)) return null;
  return (
    <section className="card poster-share" id="afisler" aria-labelledby="afisler-h">
      <div className="ps-head">
        <span className="icon-tile amber"><Images size={20} /></span>
        <div>
          <h2 id="afisler-h">Gruplara göre afiş paylaş</h2>
          <p className="small muted">Her kategorinin ödül afişini indirin, hazır mesajla birlikte ilgili WhatsApp grubuna (ör. 4–5. sınıf velileri) gönderin.
            Mesajdaki link o kategorinin ödüllerini açar ve önizlemede afişi gösterir.</p>
        </div>
      </div>
      <div className="ps-grid">
        {cats.map((c, i) => {
          const col = catColor(i);
          const msg = groupMessage(d, c);
          const inCat = d.all.filter((g) => g.category === c.id);
          const applied = inCat.filter((g) => g.status === "katiliyor").length;
          const total = (c.prizeTables ?? []).reduce((n, t) => n + prizeTotal(t), 0);
          return (
            <article key={c.id} className="ps-cat" style={{ "--c": col.ring, "--c-bg": col.bg, "--c-fg": col.fg } as React.CSSProperties}>
              <header>
                <CatChip x={d.x} id={c.id} />
                <div><b>{c.title}</b><small>{c.who}</small></div>
              </header>
              <div className="ps-meta">
                {c.prize && <span>🏆 {c.prize}{total && !c.prize.includes(String(total)) ? ` · ${total} ödül` : ""}</span>}
                <span>👥 {inCat.length} davetli · {applied} başvurdu</span>
              </div>
              {c.posters?.length ? (
                <div className="ps-posters">
                  {c.posters.map((p) => (
                    <figure key={p.src}>
                      <a href={p.src} target="_blank" rel="noopener">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={p.thumb ?? p.src} alt={`${c.title}${p.label ? " — " + p.label : ""} ödül afişi`} loading="lazy" />
                      </a>
                      <figcaption>
                        {p.label && <b>{p.label}</b>}
                        <a className="btn btn-sm" href={p.src} download={`${c.title}${p.label ? " " + p.label : ""} afiş.${p.src.split(".").pop()}`}>
                          <Download size={14} /> Afişi indir
                        </a>
                      </figcaption>
                    </figure>
                  ))}
                </div>
              ) : <p className="small muted">Bu kategoriye afiş eklenmedi (Bilgiler → kategori kartı → Afiş ve ödül listesi).</p>}
              <details className="ps-msg">
                <summary>Grup mesajı</summary>
                <pre>{msg}</pre>
              </details>
              <div className="ps-actions">
                <a className="btn btn-wa btn-sm" href={`https://wa.me/?text=${encodeURIComponent(msg)}`} target="_blank" rel="noopener">
                  <Send size={14} /> WhatsApp&apos;ta paylaş
                </a>
                <CopyButton text={msg} label="Mesajı kopyala" />
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
