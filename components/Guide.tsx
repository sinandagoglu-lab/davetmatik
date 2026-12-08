"use client";
import { useCallback, useEffect, useLayoutEffect, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowLeft, ArrowRight, BookOpen, CircleHelp, Lightbulb, PlayCircle, RotateCcw, X } from "lucide-react";
import Link from "next/link";
import { markGuide, resetGuide } from "@/app/actions/guide";
import type { TourStep } from "@/lib/guide";

const START_EVENT = "dm:tour-start";

/** Spotlight tour: highlights an element and shows an explanation card next to it. */
export function Tour({ id, steps, autoStart }: { id: string; steps: TourStep[]; autoStart: boolean }) {
  const [i, setI] = useState<number | null>(null);
  const [rect, setRect] = useState<DOMRect | null>(null);
  const [vw, setVw] = useState({ w: 0, h: 0 });

  useEffect(() => {
    (window as unknown as { __dmTour?: boolean }).__dmTour = true;
    const start = () => setI(0);
    window.addEventListener(START_EVENT, start);
    const t = autoStart ? setTimeout(start, 500) : undefined;
    return () => { window.removeEventListener(START_EVENT, start); clearTimeout(t); (window as unknown as { __dmTour?: boolean }).__dmTour = false; };
  }, [autoStart]);

  const step = i === null ? null : steps[i];
  const measure = useCallback(() => {
    setVw({ w: window.innerWidth, h: window.innerHeight });
    const el = step?.target ? document.querySelector(step.target) : null;
    setRect(el ? el.getBoundingClientRect() : null);
  }, [step]);

  useLayoutEffect(() => {
    if (!step) return;
    const el = step.target ? document.querySelector(step.target) : null;
    if (el) el.scrollIntoView({ block: "center", behavior: "smooth" });
    measure();
    const t = setTimeout(measure, 450); // after smooth scroll
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", measure, true);
    return () => { clearTimeout(t); window.removeEventListener("resize", measure); window.removeEventListener("scroll", measure, true); };
  }, [step, measure]);

  const finish = useCallback(() => { setI(null); markGuide(id); }, [id]);

  useEffect(() => {
    if (i === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") finish();
      if (e.key === "ArrowRight") setI((x) => (x !== null && x < steps.length - 1 ? x + 1 : x));
      if (e.key === "ArrowLeft") setI((x) => (x ? x - 1 : x));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [i, steps.length, finish]);

  if (i === null || !step) return null;

  // Card placement: below the target if there is room, otherwise above; centred if no target.
  const W = Math.min(360, vw.w - 32);
  const pad = 8;
  let style: React.CSSProperties;
  if (rect && vw.w) {
    const below = vw.h - rect.bottom > 230 || rect.top < 230;
    const left = Math.max(16, Math.min(rect.left + rect.width / 2 - W / 2, vw.w - W - 16));
    style = below ? { top: Math.min(rect.bottom + pad + 12, vw.h - 220), left, width: W } : { bottom: vw.h - rect.top + pad + 12, left, width: W };
    if (vw.w < 640) style = { left: 16, right: 16, bottom: 16 };
  } else {
    style = { top: "50%", left: "50%", transform: "translate(-50%, -50%)", width: W };
  }
  const last = i === steps.length - 1;

  return createPortal(
    <div className="tour-layer" role="dialog" aria-modal="true" aria-label={step.title}>
      {rect ? (
        <div className="tour-spot" style={{ top: rect.top - pad, left: rect.left - pad, width: rect.width + pad * 2, height: rect.height + pad * 2 }} />
      ) : (
        <div className="tour-dim" />
      )}
      <div className="tour-card" style={style}>
        <div className="tour-top">
          <span className="badge b-brand plain">Kılavuz · {i + 1}/{steps.length}</span>
          <button className="btn btn-ghost btn-sm icon-btn" onClick={finish} aria-label="Turu kapat"><X size={16} /></button>
        </div>
        <h3>{step.title}</h3>
        <p>{step.body}</p>
        <div className="tour-dots">{steps.map((_, k) => <i key={k} className={k === i ? "on" : ""} />)}</div>
        <div className="tour-actions">
          {i > 0 ? <button className="btn btn-sm" onClick={() => setI(i - 1)}><ArrowLeft size={14} /> Geri</button> : <button className="btn btn-sm btn-ghost" onClick={finish}>Atla</button>}
          <button className="btn btn-sm btn-grad" onClick={() => (last ? finish() : setI(i + 1))}>{last ? "Anladım" : <>İleri <ArrowRight size={14} /></>}</button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

/** Small dismissible hint card. Rendered only while not dismissed (server decides). */
export function Tip({ id, children }: { id: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(true);
  if (!open) return null;
  return (
    <div className="tip">
      <span className="icon-tile amber"><Lightbulb size={18} /></span>
      <div style={{ flex: 1 }}><b>İpucu</b><div>{children}</div></div>
      <button className="btn btn-ghost btn-sm" onClick={() => { setOpen(false); markGuide(id); }}>Anladım</button>
    </div>
  );
}

/** Help button in the top bar: restart the page tour, open the manual, reset tips. */
export function HelpMenu() {
  const [open, setOpen] = useState(false);
  const [hasTour, setHasTour] = useState(false);
  useEffect(() => {
    if (!open) return;
    setHasTour(!!(window as unknown as { __dmTour?: boolean }).__dmTour);
    const close = (e: MouseEvent) => { if (!(e.target as Element).closest(".help-menu")) setOpen(false); };
    document.addEventListener("click", close);
    return () => document.removeEventListener("click", close);
  }, [open]);
  return (
    <div className="help-menu" data-tour="help">
      <button className="btn btn-ghost btn-sm" onClick={() => setOpen(!open)} aria-expanded={open}><CircleHelp size={17} /> Yardım</button>
      {open && (
        <div className="menu">
          {hasTour && <button onClick={() => { setOpen(false); window.dispatchEvent(new Event(START_EVENT)); }}><PlayCircle size={16} /> Bu sayfanın turunu başlat</button>}
          <Link href="/kilavuz" onClick={() => setOpen(false)}><BookOpen size={16} /> Kullanım kılavuzu</Link>
          <button onClick={async () => { setOpen(false); await resetGuide(); location.reload(); }}><RotateCcw size={16} /> Tüm ipuçlarını yeniden göster</button>
        </div>
      )}
    </div>
  );
}
