"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { markGuestsSent } from "@/app/actions/guests";
import { ArrowLeft, Check, CheckCircle2, ChevronRight, Hand, Pause, Play, SkipForward, Timer, X, Zap } from "lucide-react";
import AutoSend from "./AutoSend";

export type QueueView = {
  key: string;
  ids: number[];
  href: string;
  phone: string;
  reason: string;
  people: { name: string; cat: { n: number; label: string; fg: string; bg: string; ring: string } | null }[];
  text: string;
};

type Mark = "gonderildi" | "atlandi" | "hata";
const PACES = [0, 10, 30] as const;

/**
 * Walks the organiser through the queue one number at a time. Opening WhatsApp marks the
 * item as "opened"; coming back to this tab counts it as sent and (after the chosen pause)
 * moves to the next one. Progress survives a page reload (sessionStorage).
 * With `api` (WhatsApp Business API configured) an automatic mode is offered as well (AutoSend).
 */
export default function SendQueue({ eventId, items, storeKey, backHref, api = false }: { eventId: number; items: QueueView[]; storeKey: string; backHref: string; api?: boolean }) {
  const [marks, setMarks] = useState<Record<string, Mark>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [mode, setMode] = useState<"elle" | "otomatik">(api ? "otomatik" : "elle");
  const [idx, setIdx] = useState(0);
  const [pace, setPace] = useState<number>(10);
  const [paused, setPaused] = useState(false);
  const [wait, setWait] = useState(0);
  const opened = useRef<string | null>(null);

  // restore
  useEffect(() => {
    try {
      const s = JSON.parse(sessionStorage.getItem(storeKey) ?? "{}");
      if (s.marks) setMarks(s.marks);
      if (s.errors) setErrors(s.errors);
      if (typeof s.pace === "number") setPace(s.pace);
      const first = items.findIndex((it) => !s.marks?.[it.key] || s.marks[it.key] === "hata");
      setIdx(first < 0 ? items.length : first);
    } catch { /* ignore */ }
  }, [storeKey, items]);
  useEffect(() => { sessionStorage.setItem(storeKey, JSON.stringify({ marks, errors, pace })); }, [marks, errors, pace, storeKey]);

  const nextOpen = useCallback((from: number, m: Record<string, Mark>) => {
    for (let i = from + 1; i < items.length; i++) if (!m[items[i].key] || m[items[i].key] === "hata") return i;
    return items.length;
  }, [items]);

  const mark = useCallback((key: string, v: Mark, advance = true) => {
    setMarks((m) => {
      const nm = { ...m, [key]: v };
      if (advance) {
        const i = items.findIndex((it) => it.key === key);
        const target = nextOpen(i, nm);
        if (v === "gonderildi" && pace > 0 && target < items.length) setWait(pace);
        setIdx(target);
      }
      return nm;
    });
  }, [items, nextOpen, pace]);

  // back from WhatsApp → count as sent
  useEffect(() => {
    const onBack = () => {
      if (document.visibilityState !== "visible" || !opened.current) return;
      const key = opened.current;
      opened.current = null;
      setTimeout(() => mark(key, "gonderildi"), 400);
    };
    document.addEventListener("visibilitychange", onBack);
    window.addEventListener("focus", onBack);
    return () => { document.removeEventListener("visibilitychange", onBack); window.removeEventListener("focus", onBack); };
  }, [mark]);

  // pause between messages (keeps WhatsApp's spam protection happy)
  useEffect(() => {
    if (wait <= 0 || paused) return;
    const t = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(t);
  }, [wait, paused]);

  const done = items.filter((it) => marks[it.key] === "gonderildi").length;
  const skipped = items.filter((it) => marks[it.key] === "atlandi").length;
  const failed = items.filter((it) => marks[it.key] === "hata").length;
  const setAutoMark = useCallback((key: string, v: Mark) => setMarks((m) => ({ ...m, [key]: v })), []);
  const setAutoError = useCallback((key: string, msg: string | null) => setErrors((e) => {
    const n = { ...e };
    if (msg) n[key] = msg; else delete n[key];
    return n;
  }), []);
  const cur = items[idx];
  const pct = items.length ? Math.round(((done + skipped) / items.length) * 100) : 100;

  if (!items.length) {
    return (
      <div className="card seq-done">
        <CheckCircle2 size={40} />
        <h2>Gönderilecek kimse yok</h2>
        <p className="muted">Bu listedekilerin hepsine zaten gönderildi ya da numaraları yok. Aşağıdan önceden gönderilenleri de ekleyebilirsiniz.</p>
        <Link className="btn" href={backHref}><ArrowLeft size={16} /> Panele dön</Link>
      </div>
    );
  }

  return (
    <div className="seq">
      <div className="seq-progress" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Gönderim ilerlemesi">
        <div className="bar"><i style={{ width: `${pct}%` }} /></div>
        <span><b>{done}</b> gönderildi{skipped ? ` · ${skipped} atlandı` : ""}{failed ? ` · ${failed} hata` : ""} · <b>{items.length - done - skipped - failed}</b> kaldı</span>
      </div>

      {api && (
        <div className="seq-mode" role="tablist" aria-label="Gönderim şekli">
          <button role="tab" aria-selected={mode === "otomatik"} className={mode === "otomatik" ? "on" : ""} onClick={() => setMode("otomatik")}><Zap size={15} /> Otomatik (WhatsApp Business API)</button>
          <button role="tab" aria-selected={mode === "elle"} className={mode === "elle" ? "on" : ""} onClick={() => setMode("elle")}><Hand size={15} /> Elle (WhatsApp&apos;ta gönder)</button>
        </div>
      )}

      {api && mode === "otomatik" ? (
        done + skipped < items.length ? (
          <AutoSend eventId={eventId} items={items} marks={marks} setMark={setAutoMark} setError={setAutoError} />
        ) : (
          <div className="card seq-done">
            <CheckCircle2 size={44} />
            <h2>Liste tamamlandı</h2>
            <p className="muted">{done} numaraya otomatik gönderildi{skipped ? `, ${skipped} atlandı` : ""}. Panelde “Gönderildi” olarak işaretlendiler.</p>
            <Link className="btn btn-primary" href={backHref}><ArrowLeft size={16} /> Panele dön</Link>
          </div>
        )
      ) : cur ? (
        <article className="card seq-card" aria-live="polite">
          <div className="seq-pos">{idx + 1} / {items.length}</div>
          <div className="seq-people">
            {cur.people.map((p) => (
              <div key={p.name} className="seq-person">
                <span className="avatar">{p.name.split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toLocaleUpperCase("tr-TR")}</span>
                <b>{p.name}</b>
                {p.cat && <span className="cat-chip" style={{ color: p.cat.fg, background: p.cat.bg }}><b style={{ background: p.cat.ring }}>{p.cat.n}</b>{p.cat.label}</span>}
              </div>
            ))}
          </div>
          <div className="seq-meta"><span className="seq-phone">{cur.phone}</span><span className="why">{cur.reason}</span></div>
          <details className="seq-text"><summary>Gidecek mesaj</summary><div className="wa-bubble">{cur.text}</div></details>

          {wait > 0 && !paused ? (
            <div className="seq-wait">
              <Timer size={18} /> Sıradaki için {wait} sn bekleniyor
              <button className="btn btn-sm" onClick={() => setWait(0)}>Beklemeden geç</button>
            </div>
          ) : (
            <a className="btn btn-wa btn-lg seq-send" href={cur.href} target="_blank" rel="noopener"
              onClick={() => { opened.current = cur.key; }}>
              WhatsApp&apos;ta gönder <ChevronRight size={20} />
            </a>
          )}
          <div className="seq-ctl">
            <button className="btn btn-sm" onClick={() => { markGuestsSent(eventId, cur.ids).catch(() => {}); mark(cur.key, "gonderildi"); }}><Check size={14} /> Gönderildi say</button>
            <button className="btn btn-sm" onClick={() => mark(cur.key, "atlandi")}><SkipForward size={14} /> Atla</button>
            <button className="btn btn-sm" onClick={() => setPaused((p) => !p)}>{paused ? <><Play size={14} /> Devam</> : <><Pause size={14} /> Duraklat</>}</button>
            <span className="seq-pace" role="group" aria-label="Mesajlar arası bekleme">
              Ara:
              {PACES.map((p) => <button key={p} className={pace === p ? "on" : ""} aria-pressed={pace === p} onClick={() => setPace(p)}>{p ? `${p} sn` : "yok"}</button>)}
            </span>
          </div>
        </article>
      ) : (
        <div className="card seq-done">
          <CheckCircle2 size={44} />
          <h2>Liste tamamlandı</h2>
          <p className="muted">{done} numaraya gönderildi{skipped ? `, ${skipped} atlandı` : ""}. Panelde “Gönderildi” olarak işaretlendiler.</p>
          <div className="seq-ctl" style={{ justifyContent: "center" }}>
            <Link className="btn btn-primary" href={backHref}><ArrowLeft size={16} /> Panele dön</Link>
            {skipped > 0 && <button className="btn" onClick={() => {
              const m = Object.fromEntries(Object.entries(marks).filter(([, v]) => v !== "atlandi"));
              setMarks(m); setIdx(items.findIndex((it) => !m[it.key]));
            }}>Atlananlara dön</button>}
          </div>
        </div>
      )}

      <ol className="seq-list" aria-label="Gönderim sırası">
        {items.map((it, i) => (
          <li key={it.key} className={`${marks[it.key] ?? ""}${i === idx ? " cur" : ""}`}>
            <button onClick={() => setIdx(i)} aria-current={i === idx ? "step" : undefined}>
              <span className="n">{marks[it.key] === "gonderildi" ? <Check size={13} /> : marks[it.key] === "hata" ? <X size={13} /> : i + 1}</span>
              <span className="nm">{it.people.map((p) => p.name).join(", ")}{marks[it.key] === "hata" && errors[it.key] && <small className="err">{errors[it.key]}</small>}</span>
              {it.people[0].cat && <span className="cdot" style={{ background: it.people[0].cat.ring }} title={it.people[0].cat.label} />}
              <span className="st">{marks[it.key] === "gonderildi" ? "Gönderildi" : marks[it.key] === "atlandi" ? "Atlandı" : marks[it.key] === "hata" ? "Hata" : i === idx && mode === "elle" ? "Sırada" : it.reason}</span>
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}
