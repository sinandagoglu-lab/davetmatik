"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { CalendarDays, ClipboardCheck, House, Layers, Trophy } from "lucide-react";

const ICONS = { genel: House, kategoriler: Layers, takvim: CalendarDays, oduller: Trophy, basvuru: ClipboardCheck } as const;
export type TabId = keyof typeof ICONS;

/**
 * Accessible tab bar for the exam invitation.
 * All panels are rendered on the server (children); CSS shows only the active one
 * (see .sx-tabs[data-active=…] in davetiye.css). Without JavaScript a <noscript> style
 * shows every panel and the tabs work as plain in-page links.
 * The active tab is mirrored in the URL hash (#kategoriler …) so tabs can be linked.
 */
export default function SinavTabs({ tabs, remindKey, children }: {
  tabs: { id: TabId; label: string }[];
  /** When set: after the guest opened the outside form and comes back, jump to the answer block. */
  remindKey?: string;
  children: React.ReactNode;
}) {
  const [active, setActive] = useState<TabId>(tabs[0].id);
  const bar = useRef<HTMLDivElement>(null);
  const ids = tabs.map((t) => t.id);

  const scrollTop = () => {
    const top = (bar.current?.parentElement?.getBoundingClientRect().top ?? 0) + window.scrollY;
    if (window.scrollY > top) window.scrollTo({ top, behavior: "instant" as ScrollBehavior });
  };

  /** Activate the tab for a hash: a tab id, or any element inside a panel (e.g. #cevap). */
  const fromHash = useCallback((hash: string, scroll: boolean) => {
    const id = decodeURIComponent(hash.replace(/^#/, ""));
    if (!id) return;
    const el = document.getElementById(id);
    const panel = (ids as string[]).includes(id) ? id : el?.closest("[role=tabpanel]")?.id;
    if (!panel) return;
    setActive(panel as TabId);
    if (!scroll) return;
    requestAnimationFrame(() => {
      if (panel === id) scrollTop();
      else document.getElementById(id)?.scrollIntoView({ block: "start" });
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ids.join()]);

  useEffect(() => {
    fromHash(location.hash, true);
    const onHash = () => fromHash(location.hash, true);
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, [fromHash]);

  // Came back from the outside application form → ask "did you apply?"
  useEffect(() => {
    if (!remindKey) return;
    const onClick = (ev: MouseEvent) => {
      if ((ev.target as HTMLElement).closest?.("[data-apply-link]")) sessionStorage.setItem(remindKey, "1");
    };
    const onBack = () => {
      if (document.visibilityState !== "visible" || !sessionStorage.getItem(remindKey)) return;
      sessionStorage.removeItem(remindKey);
      history.replaceState(null, "", "#cevap");
      fromHash("#cevap", true);
      const box = document.getElementById("cevap");
      box?.classList.add("sx-flash");
      setTimeout(() => box?.classList.remove("sx-flash"), 2400);
    };
    document.addEventListener("click", onClick);
    document.addEventListener("visibilitychange", onBack);
    window.addEventListener("focus", onBack);
    return () => {
      document.removeEventListener("click", onClick);
      document.removeEventListener("visibilitychange", onBack);
      window.removeEventListener("focus", onBack);
    };
  }, [remindKey, fromHash]);

  const select = (id: TabId, focus = false) => {
    setActive(id);
    history.replaceState(null, "", id === ids[0] ? location.pathname + location.search : `#${id}`);
    if (focus) document.getElementById(`tab-${id}`)?.focus();
    requestAnimationFrame(scrollTop);
  };

  const onKey = (ev: React.KeyboardEvent) => {
    const i = ids.indexOf(active);
    const to = ev.key === "ArrowRight" ? (i + 1) % ids.length
      : ev.key === "ArrowLeft" ? (i - 1 + ids.length) % ids.length
      : ev.key === "Home" ? 0 : ev.key === "End" ? ids.length - 1 : -1;
    if (to < 0) return;
    ev.preventDefault();
    select(ids[to], true);
  };

  return (
    <div className="sx-tabs" data-active={active}>
      <noscript><style>{".sx-tabs .sx-panel{display:block!important}.sx-sticky{display:none}"}</style></noscript>
      <div className="sx-tabbar" ref={bar}>
        <div role="tablist" aria-label="Davetiye bölümleri" onKeyDown={onKey}>
          {tabs.map((t) => {
            const Icon = ICONS[t.id];
            const on = t.id === active;
            return (
              <a key={t.id} id={`tab-${t.id}`} href={`#${t.id}`} role="tab" aria-selected={on} aria-controls={t.id}
                tabIndex={on ? 0 : -1} className={on ? "on" : undefined}
                onClick={(ev) => { ev.preventDefault(); select(t.id); }}>
                <Icon size={20} aria-hidden="true" /><span>{t.label}</span>
              </a>
            );
          })}
        </div>
      </div>
      {children}
    </div>
  );
}

/** Mobile sticky "Başvuru formuna git" bar; hides while an in-page CTA is on screen. */
export function StickyApply({ href, label = "Başvuru formuna git", sub }: { href: string; label?: string; sub?: string }) {
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    const seen = new Set<Element>();
    const io = new IntersectionObserver((list) => {
      for (const en of list) { if (en.isIntersecting) seen.add(en.target); else seen.delete(en.target); }
      setHidden(seen.size > 0);
    }, { threshold: 0.5 });
    document.querySelectorAll("[data-apply-cta]").forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);
  return (
    <div className={`sx-sticky${hidden ? " is-hidden" : ""}`} aria-hidden={hidden || undefined}>
      <a className="sx-cta" href={href} target="_blank" rel="noopener noreferrer" data-apply-link tabIndex={hidden ? -1 : undefined}>
        <span><b>{label}</b>{sub && <small>{sub}</small>}</span>
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M7 17 17 7M8 7h9v9" /></svg>
      </a>
    </div>
  );
}
