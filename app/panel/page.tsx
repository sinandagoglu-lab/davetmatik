import Link from "next/link";
import { CalendarDays, CalendarClock, MapPin, Plus, Search, Sparkles, UserRound, Users, UserCheck } from "lucide-react";
import TopBar from "@/components/TopBar";
import EventIcon from "@/components/EventIcon";
import { Tip, Tour } from "@/components/Guide";
import { users } from "@/lib/repo/users";
import { TIPS, TOURS } from "@/lib/guide";
import { requireUser } from "@/lib/auth";
import { events, type EventWithStats as Row } from "@/lib/repo/events";
import { EVENT_TYPES, daysUntil, eventNames, formatDate, statusLabels } from "@/lib/util";

export const metadata = { title: "Etkinliklerim" };


export default async function Panel({ searchParams }: { searchParams: Promise<{ q?: string; f?: string }> }) {
  const user = await requireUser();
  const sp = await searchParams;
  const firma = user.account_type === "firma";
  let list = events.listWithStats(user.id);

  const all = list;
  const q = (sp.q ?? "").trim().toLocaleLowerCase("tr-TR");
  if (q) list = list.filter((e) => [e.name1, e.name2, e.client_name, e.place].join(" ").toLocaleLowerCase("tr-TR").includes(q));
  const f = sp.f ?? "yaklasan";
  const upcoming = (e: Row) => (daysUntil(e.date) ?? 1) >= 0;
  const shown = f === "gecmis" ? list.filter((e) => !upcoming(e)) : f === "tumu" ? list : list.filter(upcoming);
  const firstName = user.name.split(" ")[0];
  const guide = users.guide(user);
  // Exam events count applications, not attending people.
  const exams = all.filter((e) => e.type === "sinav");
  const comingPeople = all.filter((e) => e.type !== "sinav").reduce((a, e) => a + e.people, 0);
  const applications = exams.reduce((a, e) => a + e.yes, 0);

  return (
    <>
      <TopBar />
      <main className="container page">
        <div className="page-head">
          <div>
            <div className="eyebrow">{firma ? "Firma paneli" : `Merhaba ${firstName}`}</div>
            <h1>{firma ? "Müşteri etkinlikleri" : "Etkinliklerim"}</h1>
          </div>
          <div className="actions"><Link href="/panel/yeni" className="btn btn-grad" data-tour="new-event"><Plus size={18} /> Yeni etkinlik</Link></div>
        </div>

        {all.length > 0 && (
          <div className="grid grid-4" style={{ marginBottom: 22 }} data-tour="stats">
            <div className="stat"><span className="icon-tile"><CalendarClock size={20} /></span><div><div className="n">{all.filter(upcoming).length}</div><div className="l">Yaklaşan etkinlik</div></div></div>
            <div className="stat"><span className="icon-tile blue"><Users size={20} /></span><div><div className="n">{all.reduce((a, e) => a + e.total, 0)}</div><div className="l">Toplam davetli</div></div></div>
            <div className="stat"><span className="icon-tile green"><UserCheck size={20} /></span><div><div className="n">{exams.length && exams.length === all.length ? applications : comingPeople}</div><div className="l">{exams.length && exams.length === all.length ? "Başvuru" : `Katılacak kişi${exams.length ? ` · ${applications} başvuru` : ""}`}</div></div></div>
            <div className="stat"><span className="icon-tile amber"><Sparkles size={20} /></span><div><div className="n">{all.reduce((a, e) => a + (e.total - e.yes - e.no), 0)}</div><div className="l">Cevap bekleniyor</div></div></div>
          </div>
        )}

        <Tour id="tur:panel" steps={TOURS["tur:panel"]} autoStart={!guide["tur:panel"]} />
        {firma && all.length > 0 && !guide["ipucu:firma"] && <Tip id="ipucu:firma">{TIPS["ipucu:firma"]}</Tip>}

        {all.length > 0 && (
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap", alignItems: "center", marginBottom: 18 }}>
            <div className="tabs">
              {[["yaklasan", "Yaklaşan"], ["gecmis", "Geçmiş"], ["tumu", "Tümü"]].map(([k, l]) => (
                <Link key={k} href={`/panel?f=${k}${q ? `&q=${encodeURIComponent(q)}` : ""}`} className={`tab ${f === k ? "on" : ""}`}>{l}</Link>
              ))}
            </div>
            <form style={{ marginLeft: "auto", width: 300, maxWidth: "100%" }} className="input-icon">
              <input type="hidden" name="f" value={f} />
              <Search size={16} />
              <input type="search" name="q" defaultValue={sp.q ?? ""} placeholder={firma ? "Müşteri, isim veya mekân ara" : "Etkinlik ara"} />
            </form>
          </div>
        )}

        {all.length === 0 ? (
          <div className="card empty-hero">
            <span className="icon-tile grad" style={{ width: 64, height: 64, borderRadius: 20, margin: "0 auto" }}><Sparkles size={28} /></span>
            <h2>İlk davetiyeni oluşturalım</h2>
            <p className="muted" style={{ maxWidth: 420, margin: "0 auto 22px" }}>Etkinlik bilgilerini gir, fotoğrafınla davetiyeni tasarla, davetlilerine WhatsApp'tan gönder. Hepsi birkaç dakika.</p>
            <Link href="/panel/yeni" className="btn btn-grad btn-lg" data-tour="first-event"><Plus size={18} /> İlk etkinliğimi oluştur</Link>
          </div>
        ) : shown.length === 0 ? (
          <div className="card empty">Bu filtrede etkinlik yok.</div>
        ) : (
          <div className="grid grid-3">
            {shown.map((e) => {
              const d = daysUntil(e.date);
              const wait = e.total - e.yes - e.no;
              const sinav = e.type === "sinav";
              const lb = statusLabels(e.type);
              const pct = e.total ? Math.round(((sinav ? e.yes : e.yes + e.no) / e.total) * 100) : 0;
              return (
                <Link key={e.id} href={`/panel/${e.id}`} className="card event-card">
                  <div className="event-cover">
                    {e.has_image ? <img src={`/gorsel/${e.slug}`} alt="" /> : <div className="placeholder"><EventIcon type={e.type} size={40} strokeWidth={1.5} /></div>}
                    <span className="badge plain tag"><EventIcon type={e.type} size={13} /> {EVENT_TYPES[e.type]?.label}</span>
                    {d !== null && <span className="badge plain when">{d < 0 ? "Geçti" : d === 0 ? "Bugün!" : `${e.type === "sinav" ? "Sınava " : ""}${d} gün kaldı`}</span>}
                  </div>
                  <div className="event-body">
                    <h3 className="serif">{eventNames(e)}</h3>
                    <div className="event-meta">
                      <span><CalendarDays size={14} /> {e.date ? formatDate(e.date, false) : "Tarih yok"}</span>
                      {e.place && <span><MapPin size={14} /> {e.place}</span>}
                      {firma && e.client_name && <span><UserRound size={14} /> {e.client_name}</span>}
                    </div>
                    <div style={{ marginTop: 6 }}>
                      <div className="progress">
                        <i style={{ width: `${e.total ? (e.yes / e.total) * 100 : 0}%`, background: "var(--green)" }} />
                        <i style={{ width: `${e.total ? (e.no / e.total) * 100 : 0}%`, background: "var(--red)" }} />
                      </div>
                      <div className="legend" style={{ marginTop: 8 }}>
                        <span><i style={{ background: "var(--green)" }} /> {sinav ? `${e.yes} ${lb.katiliyor.toLocaleLowerCase("tr-TR")}` : `${e.people} kişi geliyor`}</span>
                        {wait > 0 && <span><i style={{ background: "var(--amber)" }} /> {wait} {sinav ? lb.bekliyor.toLocaleLowerCase("tr-TR") : "bekliyor"}</span>}
                        <span style={{ marginLeft: "auto" }}>%{pct} {sinav ? "başvuru" : "cevap"}</span>
                      </div>
                    </div>
                    {!e.has_image && <span className="badge b-brand" style={{ alignSelf: "flex-start" }}>Tasarım bekliyor</span>}
                  </div>
                </Link>
              );
            })}
            <Link href="/panel/yeni" className="new-card"><Plus size={28} /> Yeni etkinlik</Link>
          </div>
        )}
      </main>
    </>
  );
}
