import Link from "next/link";
import {
  AlertCircle, ArrowLeft, ArrowRight, Check, CheckCircle2, Clock, Download, Eye, Palette, Pencil, Send, Users,
} from "lucide-react";
import TopBar from "@/components/TopBar";
import EventIcon from "@/components/EventIcon";
import { Tour } from "@/components/Guide";
import { users } from "@/lib/repo/users";
import { TOURS } from "@/lib/guide";
import { requireUser } from "@/lib/auth";
import { baseUrl, ownedEvent } from "@/lib/server";
import { guests } from "@/lib/repo/guests";
import { EVENT_TYPES, daysUntil, eventNames, formatDate, formatPhone } from "@/lib/util";
import { milestone } from "@/lib/sinav";
import { remindersFor, matches, sentFor } from "@/lib/reminders";
import PanelTabs from "@/components/panel/PanelTabs";
import GuestsTab from "@/components/panel/GuestsTab";
import RemindersTab from "@/components/panel/RemindersTab";
import StatsTab from "@/components/panel/StatsTab";
import { PANEL_TABS, panelData, pct, type PanelTab } from "@/components/panel/shared";

export const metadata = { title: "Etkinlik paneli" };

export default async function EventPanel({ params, searchParams }: {
  params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string; hata?: string; s?: string; q?: string; kat?: string; sekme?: string }>;
}) {
  const user = await requireUser();
  const { id } = await params;
  const sp = await searchParams;
  const e = ownedEvent(user, id);
  const base = await baseUrl();
  const publicUrl = `${base}/d/${e.slug}`;
  const d = panelData(e, guests.list(e.id), publicUrl);
  const { all, sinav, x, unsent, wait, yes, no } = d;
  const tab: PanelTab = PANEL_TABS.some((t) => t.id === sp.sekme) ? (sp.sekme as PanelTab) : "davetliler";
  const reminders = remindersFor(e, new Date());
  const dueToday = reminders.filter((r) => r.state === "bugun" && all.some((g) => matches(r, g) && g.phone && !sentFor(r, g))).length;
  const upcoming = reminders.filter((r) => r.state === "yakinda").length;
  const son = x ? milestone(x, "basvuru-son") : undefined;
  // Exam events: count down to the "Sınav günü" milestone (same source as the invitation page).
  const days = daysUntil((x && milestone(x, "sinav")?.date) || e.date);
  const sonDays = son ? daysUntil(son.date) : null;

  // Guidance: what should the user do next?
  const steps = [
    { done: !!e.has_image, title: "Davetiyeni tasarla", text: "Şablon seç, fotoğrafını ekle, yazıları yerleştir.", href: `/panel/${e.id}/tasarim`, cta: e.has_image ? "Tasarımı düzenle" : "Tasarla", Icon: Palette },
    { done: all.length > 0, title: sinav ? "Katılımcıları ekle" : "Davetlileri ekle", text: sinav ? "Tek tek ya da Excel'den kategorisiyle toplu yapıştır." : "Tek tek ya da Excel'den toplu yapıştır.", href: "#ekle", cta: all.length ? `${all.length} davetli` : "Davetli ekle", Icon: Users },
    { done: all.length > 0 && unsent.length === 0, title: "WhatsApp'tan gönder", text: "Her davetliye kişiye özel linkini gönder.", href: `/panel/${e.id}?s=gonderilmedi#davetliler`, cta: !all.length ? "Önce davetli ekleyin" : unsent.length ? `${unsent.length} kişi gönderilmedi` : "Hepsi gönderildi", Icon: Send },
    sinav
      ? { done: all.length > 0 && wait.length === 0, title: "Başvuruları takip et", text: "Başvuranları işaretle, başvurmayanlara zamanında hatırlat.", href: `/panel/${e.id}?sekme=hatirlatmalar`, cta: !all.length ? "Gönderimden sonra" : wait.length ? `${wait.length} kişi henüz başvurmadı` : "Herkes başvurdu", Icon: CheckCircle2 }
      : { done: all.length > 0 && wait.length === 0, title: "Cevapları takip et", text: "Gelmeyenleri hatırlat, sayıyı netleştir.", href: `/panel/${e.id}?s=bekliyor#davetliler`, cta: !all.length ? "Gönderimden sonra" : wait.length ? `${wait.length} cevap bekleniyor` : "Tüm cevaplar geldi", Icon: CheckCircle2 },
  ];
  const current = steps.findIndex((s) => !s.done);
  const guide = users.guide(user);
  // Skip tour steps whose target is not on the page (e.g. the guide card once everything is done).
  const tourSteps = TOURS["tur:etkinlik"].filter((s) => current !== -1 || s.target !== '[data-tour="steps"]');

  return (
    <>
      <TopBar />
      <main className="container page">
        <Link href="/panel" className="crumb"><ArrowLeft size={14} /> {user.account_type === "firma" ? "Müşteri etkinlikleri" : "Etkinliklerim"}</Link>
        <div className="page-head">
          <div style={{ display: "flex", gap: 16, alignItems: "center" }}>
            <span className="icon-tile grad" style={{ width: 56, height: 56, borderRadius: 18 }}><EventIcon type={e.type} size={26} /></span>
            <div>
              <div className="eyebrow">{EVENT_TYPES[e.type]?.label}{e.client_name ? ` · ${e.client_name}` : ""}{e.client_phone ? ` · ${formatPhone(e.client_phone)}` : ""}</div>
              <h1 className="serif">{eventNames(e)}</h1>
              <div className="small muted" style={{ display: "flex", gap: 12, flexWrap: "wrap", marginTop: 4 }}>
                <span>{e.date ? formatDate(e.date) : "Tarih yok"}{e.time ? `, ${e.time}` : ""}</span>
                {e.place && <span>· {e.place}</span>}
                {days !== null && days >= 0 && <span className="badge b-brand plain"><Clock size={12} /> {days === 0 ? "Bugün!" : `${sinav ? "Sınava " : ""}${days} gün kaldı`}</span>}
                {sonDays !== null && sonDays >= 0 && <span className="badge b-wait plain"><Clock size={12} /> Son başvuruya {sonDays === 0 ? "son gün!" : `${sonDays} gün`}</span>}
              </div>
            </div>
          </div>
          <div className="actions">
            <Link href={`/panel/${e.id}/duzenle`} className="btn"><Pencil size={16} /> Bilgiler</Link>
            <a href={`/panel/${e.id}/csv`} className="btn"><Download size={16} /> Excel</a>
            <a href={publicUrl} target="_blank" className="btn btn-primary"><Eye size={16} /> Davetiyeyi gör</a>
          </div>
        </div>

        {sp.ok && <div className="alert alert-ok"><CheckCircle2 size={18} />{sp.ok}</div>}
        {sp.hata && <div className="alert alert-error"><AlertCircle size={18} />{sp.hata}</div>}

        <PanelTabs id={e.id} active={tab} badges={{
          davetliler: { text: String(all.length) },
          hatirlatmalar: dueToday ? { text: `${dueToday} bugün`, hot: true } : upcoming ? { text: `${upcoming} yaklaşan` } : null,
          istatistik: all.length ? { text: `%${pct(sinav ? yes.length : yes.length + no.length, all.length)}` } : null,
        }} />

        {tab === "davetliler" && (
          <>
            {current !== -1 && (
              <div className="card" style={{ marginBottom: 18 }} data-tour="steps">
                <div className="card-head">
                  <h2>Sıradaki adım: {steps[current].title}</h2>
                  <span className="small muted" style={{ marginLeft: "auto" }}>{steps.filter((s) => s.done).length} / {steps.length} tamamlandı</span>
                </div>
                <div className="steps">
                  {steps.map((s, i) => (
                    <Link key={s.title} href={s.href} className={`step ${s.done ? "done" : i === current ? "current" : ""}`}>
                      <span className="num">{s.done ? <Check size={15} strokeWidth={3} /> : i + 1}</span>
                      <b>{s.title}</b>
                      <p>{s.text}</p>
                      <span className="go">{s.cta} <ArrowRight size={14} /></span>
                    </Link>
                  ))}
                </div>
              </div>
            )}

            <Tour id="tur:etkinlik" steps={tourSteps} autoStart={!guide["tur:etkinlik"]} />
            <GuestsTab d={d} sp={sp} guide={guide} />
          </>
        )}
        {tab === "hatirlatmalar" && <RemindersTab d={d} reminders={reminders} />}
        {tab === "istatistik" && <StatsTab d={d} />}
      </main>
    </>
  );
}
