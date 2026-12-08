"use client";
import { useEffect, useRef, useState } from "react";
import { AlertTriangle, Loader2, Play, Square, Zap } from "lucide-react";
import { sendQueueItemViaApi } from "@/app/actions/whatsapp";
import type { QueueView } from "./SendQueue";

export type AutoMark = "gonderildi" | "atlandi" | "hata";
const DELAYS = [3, 10, 30] as const;
const MAX_RATE_RETRIES = 3;

/**
 * Automatic mode of the sequential send (WhatsApp Business Cloud API). The browser walks the
 * queue: one server action call per number, a pause between calls, stop at any time.
 * Already sent / skipped numbers are not sent again; failed ones are retried on the next start.
 */
export default function AutoSend({ eventId, items, marks, setMark, setError }: {
  eventId: number;
  items: QueueView[];
  marks: Record<string, AutoMark>;
  setMark: (key: string, v: AutoMark) => void;
  setError: (key: string, msg: string | null) => void;
}) {
  const [running, setRunning] = useState(false);
  const [delay, setDelay] = useState<number>(3);
  const [current, setCurrent] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const runRef = useRef(false);
  const marksRef = useRef(marks);
  useEffect(() => { marksRef.current = marks; }, [marks]);
  useEffect(() => () => { runRef.current = false; }, []);

  /** Sleep that ends early when stopped; shows a countdown. */
  const pause = async (ms: number, label: (s: number) => string) => {
    const end = Date.now() + ms;
    while (runRef.current && Date.now() < end) {
      setNote(label(Math.ceil((end - Date.now()) / 1000)));
      await new Promise((r) => setTimeout(r, 250));
    }
    setNote(null);
  };

  const start = async () => {
    if (runRef.current) return;
    runRef.current = true;
    setRunning(true);
    const todo = items.filter((it) => marksRef.current[it.key] !== "gonderildi" && marksRef.current[it.key] !== "atlandi");
    let sentAny = false;
    for (const it of todo) {
      if (!runRef.current) break;
      if (sentAny) await pause(delay * 1000, (s) => `Sıradaki mesaj ${s} sn sonra`);
      if (!runRef.current) break;
      setCurrent(it.key);
      let tries = 0;
      for (;;) {
        let r: Awaited<ReturnType<typeof sendQueueItemViaApi>>;
        try {
          r = await sendQueueItemViaApi(eventId, it.ids);
        } catch {
          r = { ok: false, error: "Sunucuya ulaşılamadı." };
        }
        if (r.ok) { setMark(it.key, "gonderildi"); setError(it.key, null); break; }
        if (r.rateLimited && tries < MAX_RATE_RETRIES && runRef.current) {
          tries++;
          await pause(r.retryAfterMs ?? 30_000, (s) => `WhatsApp hız sınırı: ${s} sn bekleniyor (deneme ${tries}/${MAX_RATE_RETRIES})`);
          if (!runRef.current) break;
          continue;
        }
        setMark(it.key, "hata");
        setError(it.key, r.error);
        if (r.rateLimited) { runRef.current = false; setNote("Hız sınırı sürüyor; gönderim durduruldu. Birkaç dakika sonra yeniden başlatın."); }
        break;
      }
      sentAny = true;
    }
    setCurrent(null);
    runRef.current = false;
    setRunning(false);
  };

  const stop = () => { runRef.current = false; setRunning(false); };

  const left = items.filter((it) => marks[it.key] !== "gonderildi" && marks[it.key] !== "atlandi").length;
  const failed = items.filter((it) => marks[it.key] === "hata").length;
  const cur = items.find((it) => it.key === current);

  return (
    <article className="card seq-card seq-auto" aria-live="polite">
      <div className="seq-auto-head">
        <Zap size={18} aria-hidden="true" />
        <div>
          <b>Otomatik gönder (WhatsApp Business API)</b>
          <p className="muted">Mesajlar onaylı şablonla, sunucudan tek tek gönderilir. Sayfayı açık tutun; istediğiniz an durdurabilirsiniz.</p>
        </div>
      </div>

      {running && cur && (
        <div className="seq-auto-now"><Loader2 size={16} className="spin" /> Gönderiliyor: <b>{cur.people.map((p) => p.name).join(", ")}</b> <span className="muted">{cur.phone}</span></div>
      )}
      {note && <div className="seq-wait">{note}</div>}
      {!running && failed > 0 && (
        <div className="seq-auto-err"><AlertTriangle size={16} /> {failed} numaraya gönderilemedi — hata mesajları listede. Yeniden başlatınca tekrar denenir.</div>
      )}

      {running ? (
        <button className="btn btn-lg seq-send" onClick={stop}><Square size={18} /> Durdur</button>
      ) : left > 0 ? (
        <button className="btn btn-wa btn-lg seq-send" onClick={start}><Play size={18} /> {failed || left < items.length ? "Devam et" : "Otomatik göndermeyi başlat"} ({left} numara)</button>
      ) : null}

      <div className="seq-ctl">
        <span className="seq-pace" role="group" aria-label="Mesajlar arası bekleme" style={{ marginLeft: 0 }}>
          Mesajlar arası:
          {DELAYS.map((d) => <button key={d} className={delay === d ? "on" : ""} aria-pressed={delay === d} disabled={running} onClick={() => setDelay(d)}>{d} sn</button>)}
        </span>
      </div>
    </article>
  );
}
