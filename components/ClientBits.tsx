"use client";
import { useEffect, useState } from "react";

export function CopyButton({ text, label = "Linki kopyala", className = "btn btn-sm" }: { text: string; label?: React.ReactNode; className?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button type="button" className={className} onClick={async () => {
      try { await navigator.clipboard.writeText(text); } catch {
        const t = document.createElement("textarea"); t.value = text; document.body.appendChild(t); t.select(); document.execCommand("copy"); t.remove();
      }
      setDone(true); setTimeout(() => setDone(false), 1500);
    }}>{done ? "✓ Kopyalandı" : label}</button>
  );
}

export function ConfirmSubmit({ message, children, className = "btn btn-sm btn-danger" }: { message: string; children: React.ReactNode; className?: string }) {
  return (
    <button className={className} onClick={(e) => { if (!confirm(message)) e.preventDefault(); }}>{children}</button>
  );
}

const DEFAULT_LABELS = { bekliyor: "Cevap bekleniyor", katiliyor: "Katılıyor", katilmiyor: "Katılmıyor" };

/** Organiser changes a guest's answer; submits its form on change. `labels` come from statusLabels(e.type). */
export function StatusSelect({ status, count, max, labels = DEFAULT_LABELS, showCount = true }: {
  status: string; count: number; max: number; labels?: Record<"bekliyor" | "katiliyor" | "katilmiyor", string>; showCount?: boolean;
}) {
  return (
    <span style={{ display: "inline-flex", gap: 4 }}>
      <select name="status" defaultValue={status} className="mini-select" aria-label="Durumu değiştir"
        onChange={(e) => e.currentTarget.form?.requestSubmit()}>
        <option value="bekliyor">{labels.bekliyor}</option>
        <option value="katiliyor">{labels.katiliyor}</option>
        <option value="katilmiyor">{labels.katilmiyor}</option>
      </select>
      {showCount && status === "katiliyor" && (
        <select name="count" defaultValue={String(count || 1)} className="mini-select"
          onChange={(e) => e.currentTarget.form?.requestSubmit()} title="Kişi sayısı" aria-label="Kişi sayısı">
          {Array.from({ length: Math.max(max, count, 1) }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{n} kişi</option>)}
        </select>
      )}
    </span>
  );
}

/** A <select> that submits its form as soon as the value changes (e.g. guest category). */
export function AutoSelect({ name, value, options, label, placeholder }: {
  name: string; value: string; options: { value: string; label: string }[]; label: string; placeholder?: string;
}) {
  return (
    <select name={name} defaultValue={value} className="mini-select" aria-label={label} title={label}
      onChange={(e) => e.currentTarget.form?.requestSubmit()}>
      {placeholder !== undefined && <option value="">{placeholder}</option>}
      {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
  );
}

/** Floating "RSVP" button that hides once the RSVP card is on screen. */
export function StickyRsvp() {
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    const el = document.getElementById("lcv");
    if (!el) return;
    const io = new IntersectionObserver(([en]) => setHidden(en.isIntersecting), { threshold: 0.15 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  if (hidden) return null;
  return <div className="sticky-cta"><a href="#lcv" className="btn btn-grad">Katılım bildir</a></div>;
}
