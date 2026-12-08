import Link from "next/link";
import { BarChart3, BellRing, Users } from "lucide-react";
import { PANEL_TABS, type PanelTab } from "./shared";

const ICONS = { davetliler: Users, hatirlatmalar: BellRing, istatistik: BarChart3 };

/** Section tabs of the event dashboard. Plain links (?sekme=…) so they work without JS. */
export default function PanelTabs({ id, active, badges }: {
  id: number; active: PanelTab; badges: Record<PanelTab, { text: string; hot?: boolean } | null>;
}) {
  return (
    <nav className="ptabs" aria-label="Etkinlik paneli bölümleri" data-tour="tabs">
      {PANEL_TABS.map((t) => {
        const Icon = ICONS[t.id];
        const b = badges[t.id];
        const on = t.id === active;
        return (
          <Link key={t.id} href={t.id === "davetliler" ? `/panel/${id}` : `/panel/${id}?sekme=${t.id}`}
            className={`ptab ${on ? "on" : ""}`} aria-current={on ? "page" : undefined}>
            <Icon size={17} aria-hidden />
            <span>{t.label}</span>
            {b && <span className={`ptab-badge ${b.hot ? "hot" : ""}`}>{b.text}</span>}
          </Link>
        );
      })}
    </nav>
  );
}
