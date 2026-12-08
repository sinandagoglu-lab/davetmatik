import {
  AlertCircle, ArrowRight, BookOpen, Building2, CalendarClock, CalendarDays, CalendarPlus, Check, CheckCircle2,
  ClipboardCheck, Clock, ExternalLink, FileText, Gift, Hourglass, Layers, ListChecks, MapPin, Navigation,
  Sparkles, Trophy, Users, X, ZoomIn,
} from "lucide-react";
import type { EventRow, Guest } from "@/lib/db";
import { isUmre, prizeTotal, type SinavCategory } from "@/lib/sinav";
import { catColor, catIndex } from "@/lib/catColors";
import { eventTitle, formatDate, mapsUrl, statusLabels } from "@/lib/util";
import { applyRespond, chooseCategory, openApply } from "@/app/actions/rsvp";
import SinavTabs, { StickyApply, type TabId } from "./SinavTabs";
import { dateTime, daysLeft, shortDate, sinavView, timeline } from "./sinav-view";

type SP = { tesekkur?: string; kapali?: string; hata?: string; kategori?: string; kat?: string };

const TABS: { id: TabId; label: string }[] = [
  { id: "genel", label: "Genel" },
  { id: "kategoriler", label: "Kategoriler" },
  { id: "takvim", label: "Takvim" },
  { id: "oduller", label: "Ödüller" },
  { id: "basvuru", label: "Başvuru" },
];

/** Colour-coded category chip: number badge + audience label. */
function CatChip({ c, i, big }: { c: SinavCategory; i: number; big?: boolean }) {
  const col = catColor(i);
  const num = c.title.match(/\d+/)?.[0] ?? String(i + 1);
  return (
    <span className={`sx-cat-chip${big ? " big" : ""}`} style={{ "--c-fg": col.fg, "--c-bg": col.bg, "--c-ring": col.ring } as React.CSSProperties}>
      <b aria-hidden="true">{num}</b><span>{col.label}</span>
    </span>
  );
}

function catPos(cats: SinavCategory[], id: string | null | undefined) {
  const i = cats.findIndex((c) => c.id === id);
  return i >= 0 ? i : catIndex(id);
}

/** Category prize posters as tappable thumbnails (open full size in a new tab). */
function Posters({ c, size = "md" }: { c: SinavCategory; size?: "sm" | "md" }) {
  if (!c.posters?.length) return null;
  return (
    <div className={`sx-posters ${size}`}>
      {c.posters.map((p) => (
        <a key={p.src} href={p.src} target="_blank" rel="noopener" className="sx-poster" aria-label={`${c.title}${p.label ? " — " + p.label : ""} ödül afişini büyük aç`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={p.thumb ?? p.src} alt="" loading="lazy" />
          <span className="sx-poster-cap">{p.label ? <b>{p.label}</b> : null}<ZoomIn size={14} aria-hidden="true" /> Büyüt</span>
        </a>
      ))}
    </div>
  );
}

/** One category's prizes: posters + detailed tables (umre separately, counted total). */
function PrizeBlock({ c, i, mine }: { c: SinavCategory; i: number; mine: boolean }) {
  const col = catColor(i);
  const tables = c.prizeTables ?? [];
  return (
    <article className={`sx-prize-cat${mine ? " mine" : ""}`} id={`odul-${c.id}`}
      style={{ "--c-fg": col.fg, "--c-bg": col.bg, "--c-ring": col.ring } as React.CSSProperties}>
      <header>
        <CatChip c={c} i={i} big />
        <div><h3>{c.title}</h3><small>{c.who}</small></div>
        {mine && <span className="sx-mine"><Check size={16} /> Sizin kategoriniz</span>}
      </header>
      {c.prize && <p className="sx-prize-sum"><Trophy size={18} aria-hidden="true" /> {c.prize}</p>}
      <Posters c={c} />
      {tables.map((t, ti) => {
        const umre = t.items.filter(isUmre);
        return (
          <div key={ti} className="sx-ptable">
            {t.title && <h4>{t.title}</h4>}
            {umre.map((u) => <div key={u.name} className="sx-umre"><Sparkles size={18} aria-hidden="true" /> {u.qty} {u.name} ödülü</div>)}
            <table>
              <thead><tr><th scope="col">Ödül</th><th scope="col" className="n">Adet</th></tr></thead>
              <tbody>
                {t.items.filter((it) => !isUmre(it)).map((it) => (
                  <tr key={it.name}><td>{it.name}{it.note && <small>{it.note}</small>}</td><td className="n">{it.qty}</td></tr>
                ))}
              </tbody>
              <tfoot><tr><th scope="row">Toplam</th><td className="n">{prizeTotal(t)}</td></tr></tfoot>
            </table>
          </div>
        );
      })}
    </article>
  );
}

function PanelHead({ icon, eyebrow, title, sub }: { icon: React.ReactNode; eyebrow: string; title: string; sub?: React.ReactNode }) {
  return (
    <header className="sx-phead">
      <span className="sx-ptile" aria-hidden="true">{icon}</span>
      <div><div className="sx-eyebrow">{eyebrow}</div><h2>{title}</h2>{sub && <p>{sub}</p>}</div>
    </header>
  );
}

export default function SinavInvitation({ e, guest, sp, closed }: { e: EventRow; guest?: Guest; sp: SP; closed: boolean }) {
  const v = sinavView(e);
  const { x } = v;
  const labels = statusLabels("sinav");
  const cats = x.categories;
  const myCat = guest?.category ? cats.find((c) => c.id === guest.category) : undefined;
  /** Category to put first: the guest's own, or the one the shared link points to (?kat=k2). */
  const focusCat = myCat ?? (sp.kat ? cats.find((c) => c.id === sp.kat) : undefined);
  const prizeOrder = focusCat ? [focusCat, ...cats.filter((c) => c !== focusCat)] : cats;
  const hasPrizeDetail = cats.some((c) => c.posters?.length || c.prizeTables?.length);
  const canAnswer = !!guest || !!e.open_rsvp;
  const applied = guest?.status === "katiliyor";
  const url = e.external_url;
  const tl = timeline(x);
  const map = mapsUrl(e);
  const ctaSub = v.deadline && !v.applicationsClosed ? `Son başvuru: ${shortDate(v.deadline.date)}` : undefined;

  const cta = (where: string) => url && !v.applicationsClosed ? (
    <div className="sx-cta-wrap" data-apply-cta>
      <a className="sx-cta" href={url} target="_blank" rel="noopener noreferrer" data-apply-link data-where={where}>
        <span><b>Başvuru formuna git</b><small>{v.host ? `${v.host} · yeni sekmede açılır` : "Resmî başvuru sayfası yeni sekmede açılır"}</small></span>
        <ExternalLink size={22} aria-hidden="true" />
      </a>
    </div>
  ) : url ? (
    <div className="sx-closed-cta">
      <span><Hourglass size={20} aria-hidden="true" /> Başvurular {v.deadline ? `${shortDate(v.deadline.date)} tarihinde` : ""} kapandı</span>
      <a className="btn" href={url} target="_blank" rel="noopener noreferrer">Resmî siteye git <ExternalLink size={15} /></a>
    </div>
  ) : null;

  const statusChip = guest && (
    <span className={`sx-status s-${guest.status}`}>
      {guest.status === "katiliyor" ? <CheckCircle2 size={18} /> : guest.status === "katilmiyor" ? <X size={18} /> : <Hourglass size={18} />}
      {labels[guest.status]}
    </span>
  );

  return (
    <main className="inv sx">
      <SinavTabs tabs={TABS} remindKey={canAnswer && !applied && !closed ? `dm-basvuru-${e.slug}` : undefined}>
        {/* ---------------- GENEL ---------------- */}
        <section id="genel" role="tabpanel" aria-labelledby="tab-genel" className="sx-panel hue-genel" tabIndex={-1}>
          <div className={`sx-hero${e.has_image ? " has-img" : ""}`}>
            {e.has_image ? (
              <>
                <img src={`/gorsel/${e.slug}?v=${encodeURIComponent(e.design_json?.length ?? 0)}`} alt={`${e.name1} davetiyesi`} />
                <h1 className="sr-only">{e.name1}</h1>
              </>
            ) : (
              <div className="sx-hero-in">
                <span className="sx-kicker"><Sparkles size={15} aria-hidden="true" /> {eventTitle(e)}</span>
                <h1>{e.name1}</h1>
                {x.organizer && <div className="sx-org"><Building2 size={16} aria-hidden="true" /> {x.organizer}</div>}
                {v.exam && <div className="sx-hero-date"><CalendarDays size={17} aria-hidden="true" /> Sınav: {shortDate(v.exam.date)}{v.exam.time ? ` · ${v.exam.time}` : ""}</div>}
              </div>
            )}
          </div>

          <div className="sx-card sx-greet">
            {guest ? (
              <><div className="sx-hi">Sayın</div><div className="sx-who">{guest.name}</div></>
            ) : (
              <div className="sx-who sm">{e.has_image ? e.name1 : eventTitle(e)}</div>
            )}
            {!!e.has_image && x.organizer && <div className="sx-org-line"><Building2 size={16} aria-hidden="true" /> {x.organizer}</div>}
            {e.message && <p className="sx-msg">{e.message}</p>}
            {guest && (guest.status !== "bekliyor" || myCat) && (
              <div className="sx-greet-tags">
                {statusChip}
                {myCat && <CatChip c={myCat} i={catPos(cats, myCat.id)} />}
              </div>
            )}
          </div>

          <div className="sx-count" role="group" aria-label="Geri sayım">
            <div className={`sx-count-box main${v.applicationsClosed ? " done" : ""}`}>
              <span className="l">Son başvuruya</span>
              {v.deadlineDays === null ? <b className="txt">—</b>
                : v.deadlineDays > 0 ? <><b>{v.deadlineDays}</b><span className="u">gün</span></>
                : v.deadlineDays === 0 ? <b className="txt">Bugün son gün!</b>
                : <b className="txt">Başvurular kapandı</b>}
              {v.deadline && <span className="d">{shortDate(v.deadline.date)}</span>}
            </div>
            <div className={`sx-count-box${v.examDays !== null && v.examDays < 0 ? " done" : ""}`}>
              <span className="l">Sınava</span>
              {v.examDays === null ? <b className="txt">—</b>
                : v.examDays > 0 ? <><b>{v.examDays}</b><span className="u">gün</span></>
                : v.examDays === 0 ? <b className="txt">Sınav bugün</b>
                : <b className="txt">Sınav yapıldı</b>}
              {v.exam && <span className="d">{v.examDays !== null && v.examDays < 0 && v.result ? `Sonuçlar: ${shortDate(v.result.date)}` : dateTime(v.exam)}</span>}
            </div>
          </div>

          {applied ? (
            <div className="sx-card sx-applied">
              <span className="sx-ptile green" aria-hidden="true"><CheckCircle2 size={22} /></span>
              <div><b>Başvurunuz kayıtlı</b><p>{appliedText(tl, v)}</p></div>
            </div>
          ) : cta("genel")}

          {x.prizes && (
            <a className="sx-card sx-prize-line" href="#oduller">
              <span className="sx-ptile gold" aria-hidden="true"><Trophy size={22} /></span>
              <span><small>Ödüller</small><b>{x.prizes}</b></span>
              <ArrowRight size={20} aria-hidden="true" />
            </a>
          )}

          {focusCat?.posters?.length ? (
            <a className="sx-card sx-mycat-prize" href={`#odul-${focusCat.id}`} data-tab-link="oduller">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={focusCat.posters[0].thumb ?? focusCat.posters[0].src} alt="" loading="lazy" />
              <span>
                <CatChip c={focusCat} i={catPos(cats, focusCat.id)} />
                <b>{myCat ? "Kategorinizin ödülleri" : `${focusCat.title} ödülleri`}</b>
                <small>{focusCat.prize ?? "Ödül listesini görün"}</small>
                <span className="sx-more">Ödüllere bak <ArrowRight size={16} aria-hidden="true" /></span>
              </span>
            </a>
          ) : null}

          {(v.deadline || v.exam || v.result) && <div className="sx-card sx-keydates">
            <h3><CalendarClock size={19} aria-hidden="true" /> Önemli {[v.deadline, v.exam, v.result].filter(Boolean).length === 3 ? "3 tarih" : "tarihler"}</h3>
            <ul>
              {v.deadline && <li><span className="k">Son başvuru</span><b>{shortDate(v.deadline.date)}</b><span className="r">{daysLeft(v.deadlineDays) || "Geçti"}</span></li>}
              {v.exam && <li className="hl"><span className="k">Sınav</span><b>{dateTime(v.exam)}</b><span className="r">{daysLeft(v.examDays) || "Geçti"}</span></li>}
              {v.result && <li><span className="k">Sonuçlar</span><b>{shortDate(v.result.date)}</b><span className="r">{daysLeft(tl.find((m) => m.kind === "sonuc")?.days ?? null) || "Açıklandı"}</span></li>}
            </ul>
            <a className="sx-more" href="#takvim">Tüm takvim <ArrowRight size={16} aria-hidden="true" /></a>
          </div>}

          {cats.length > 0 && (
            <a className="sx-card sx-cats-line" href="#kategoriler">
              <span className="sx-cats-chips">{cats.map((c, i) => <CatChip key={c.id} c={c} i={i} />)}</span>
              <span className="sx-more">{cats.length} kategori · Kategorinizi bulun <ArrowRight size={16} aria-hidden="true" /></span>
            </a>
          )}

          {(e.place || e.address) && (
            <div className="sx-card sx-place">
              <span className="sx-ptile" aria-hidden="true"><MapPin size={20} /></span>
              <div><small>Yer</small><b>{e.place}</b>{e.address && <div className="muted">{e.address}</div>}</div>
              {map && <a className="btn btn-sm" href={map} target="_blank" rel="noopener"><Navigation size={14} /> Yol tarifi</a>}
            </div>
          )}

          {canAnswer && !applied && (
            <p className="sx-told">Başvurunuzu yaptınız mı? <a href="#cevap">Bize bildirin</a></p>
          )}
        </section>

        {/* ---------------- KATEGORİLER ---------------- */}
        <section id="kategoriler" role="tabpanel" aria-labelledby="tab-kategoriler" className="sx-panel hue-kategoriler" tabIndex={-1}>
          <PanelHead icon={<Layers size={24} />} eyebrow="Kategoriler" title="Hangi kategoridesiniz?"
            sub="Sınıfınıza veya yaşınıza uygun kategoriyi bulun; sorular o kategorinin kitabından gelir." />
          {sp.kategori && guest && myCat && <div className="alert alert-ok" role="status"><CheckCircle2 size={18} />Kategoriniz kaydedildi: {myCat.title}</div>}
          {sp.hata && <div className="alert alert-error"><AlertCircle size={18} />{sp.hata}</div>}
          {cats.length === 0 && <p className="sx-empty">Kategori bilgisi henüz eklenmedi.</p>}
          <div className="sx-cats">
            {cats.map((c, i) => {
              const col = catColor(i);
              const mine = guest?.category === c.id;
              return (
                <article key={c.id} className={`sx-cat${mine ? " mine" : ""}`} style={{ "--c-fg": col.fg, "--c-bg": col.bg, "--c-ring": col.ring } as React.CSSProperties}>
                  <div className="sx-cat-top">
                    <span className="sx-cat-num" aria-hidden="true">{c.title.match(/\d+/)?.[0] ?? i + 1}</span>
                    <div>
                      <span className="sx-cat-aud">{col.label}</span>
                      <h3>{c.title}</h3>
                    </div>
                    {mine && <span className="sx-mine"><Check size={16} /> Sizin kategoriniz</span>}
                  </div>
                  <ul className="sx-facts">
                    <li><Users size={19} aria-hidden="true" /><span><small>Kimler katılır</small>{c.who}</span></li>
                    {c.book && <li><BookOpen size={19} aria-hidden="true" /><span><small>Okunacak kitap</small>{c.book}</span></li>}
                    {c.format && <li><Clock size={19} aria-hidden="true" /><span><small>Sınav</small>{c.format}</span></li>}
                    {c.prize && <li><Trophy size={19} aria-hidden="true" /><span><small>Ödül</small>{c.prize}</span></li>}
                  </ul>
                  {!!c.posters?.length && <Posters c={c} size="sm" />}
                  {!!c.prizeTables?.length && <a className="sx-more sx-cat-prizes" href={`#odul-${c.id}`}>Ödül listesi <ArrowRight size={16} aria-hidden="true" /></a>}
                  {guest && !mine && (
                    <form action={chooseCategory.bind(null, guest.token, c.id)}>
                      <button className="sx-btn-cat"><Check size={18} /> Benim kategorim bu</button>
                    </form>
                  )}
                </article>
              );
            })}
          </div>
          {cta("kategoriler")}
        </section>

        {/* ---------------- TAKVİM ---------------- */}
        <section id="takvim" role="tabpanel" aria-labelledby="tab-takvim" className="sx-panel hue-takvim" tabIndex={-1}>
          <PanelHead icon={<CalendarDays size={24} />} eyebrow="Takvim" title="Önemli tarihler"
            sub="Sıradaki adım vurgulanmıştır. Sınav gününü telefonunuzun takvimine ekleyebilirsiniz." />
          {tl.length === 0 && <p className="sx-empty">{v.exam ? `Sınav: ${dateTime(v.exam)}` : "Tarih bilgisi henüz eklenmedi."}</p>}
          <ol className="sx-tl">
            {tl.map((m, i) => {
              const exam = m.kind === "sinav";
              return (
                <li key={i} className={`st-${m.state}${exam ? " exam" : ""}`} aria-current={m.state === "next" ? "step" : undefined}>
                  <span className="dot" aria-hidden="true">{m.state === "past" ? <Check size={14} /> : exam ? <Trophy size={14} /> : null}</span>
                  <div className="sx-tl-body">
                    <div className="sx-tl-date">{formatDate(m.date)}{m.time ? ` · ${m.time}` : ""}</div>
                    <div className="sx-tl-label">{m.label}</div>
                    <div className="sx-tl-state">
                      {m.state === "past" ? <span className="tag past">Geçti</span>
                        : m.state === "next" ? <span className="tag next">Sıradaki · {daysLeft(m.days)}</span>
                        : <span className="tag up">Yaklaşan · {daysLeft(m.days)}</span>}
                    </div>
                    {exam && m.state !== "past" && (
                      <a className="btn sx-ics" href={`/d/${e.slug}/takvim`}><CalendarPlus size={18} /> Takvime ekle</a>
                    )}
                    {m.kind === "basvuru-son" && m.state !== "past" && (
                      <a className="btn btn-sm sx-ics-sm" href={`/d/${e.slug}/takvim?olay=basvuru-son`}><CalendarPlus size={15} /> Hatırlatıcı ekle</a>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
          {!tl.some((m) => m.kind === "sinav") && e.date && (v.examDays ?? 0) >= 0 && (
            <a className="btn sx-ics" href={`/d/${e.slug}/takvim`}><CalendarPlus size={18} /> Sınavı takvime ekle</a>
          )}
        </section>

        {/* ---------------- ÖDÜLLER ---------------- */}
        <section id="oduller" role="tabpanel" aria-labelledby="tab-oduller" className="sx-panel hue-oduller" tabIndex={-1}>
          <PanelHead icon={<Trophy size={24} />} eyebrow="Ödüller" title="Neler kazanabilirsiniz?" />
          {x.prizes && (
            <div className="sx-prize-hero">
              <Gift size={34} aria-hidden="true" />
              <p>{x.prizes}</p>
            </div>
          )}
          {hasPrizeDetail && (
            <>
              {cats.length > 1 && (
                <nav className="sx-prize-jump" aria-label="Kategoriye git">
                  {prizeOrder.map((c) => <a key={c.id} href={`#odul-${c.id}`}><CatChip c={c} i={catPos(cats, c.id)} /></a>)}
                </nav>
              )}
              <div className="sx-prize-cats">
                {prizeOrder.map((c) => <PrizeBlock key={c.id} c={c} i={catPos(cats, c.id)} mine={c === myCat} />)}
              </div>
              <p className="sx-note">Afişe dokunarak büyük hâlini açabilir, telefonunuza kaydedip paylaşabilirsiniz.</p>
            </>
          )}
          {!hasPrizeDetail && cats.some((c) => c.prize) && (
            <ul className="sx-prize-list">
              {cats.filter((c) => c.prize).map((c) => {
                const i = cats.indexOf(c);
                return (
                  <li key={c.id}>
                    <CatChip c={c} i={i} />
                    <span className="t">{c.title}</span>
                    <b>{c.prize}</b>
                  </li>
                );
              })}
            </ul>
          )}
          {!x.prizes && !cats.some((c) => c.prize) && <p className="sx-empty">Ödül bilgisi henüz eklenmedi.</p>}
          {x.rulesUrl && (
            <a className="sx-card sx-rules" href={x.rulesUrl} target="_blank" rel="noopener noreferrer">
              <FileText size={22} aria-hidden="true" /><span><b>Ödül ve kurallar şartnamede</b><small>Şartnameyi aç (PDF)</small></span><ExternalLink size={18} aria-hidden="true" />
            </a>
          )}
          {cta("oduller")}
        </section>

        {/* ---------------- BAŞVURU ---------------- */}
        <section id="basvuru" role="tabpanel" aria-labelledby="tab-basvuru" className="sx-panel hue-basvuru" tabIndex={-1}>
          <PanelHead icon={<ClipboardCheck size={24} />} eyebrow="Başvuru" title="3 adımda başvuru"
            sub={ctaSub} />

          <ol className="sx-steps">
            <li>
              <span className="n" aria-hidden="true">1</span>
              <div className="sx-card">
                <h3><ListChecks size={20} aria-hidden="true" /> Başvurmadan önce hazır olsun</h3>
                {x.checklist.length > 0 ? (
                  <ul className="sx-check">
                    {x.checklist.map((c, i) => (
                      <li key={i}><label><input type="checkbox" /><span>{c}</span></label></li>
                    ))}
                  </ul>
                ) : <p className="muted">Kimlik ve iletişim bilgilerinizi hazırlayın.</p>}
                {myCat && <p className="sx-mycat">Kategoriniz: <CatChip c={myCat} i={catPos(cats, myCat.id)} /> {myCat.title}</p>}
              </div>
            </li>
            <li>
              <span className="n" aria-hidden="true">2</span>
              <div className="sx-card">
                <h3><ExternalLink size={20} aria-hidden="true" /> Resmî formu doldurun</h3>
                {url ? cta("basvuru") : <p className="muted">Başvuru linki yakında eklenecek.</p>}
              </div>
            </li>
            <li>
              <span className="n" aria-hidden="true">3</span>
              <div className="sx-card sx-answer" id="cevap">
                <h3><CheckCircle2 size={20} aria-hidden="true" /> Başvurdunuz mu? Bize bildirin</h3>
                {!canAnswer && <p className="muted">Başvurunuzu yaptıktan sonra davet edene haber vermeyi unutmayın.</p>}
                {sp.hata && <div className="alert alert-error"><AlertCircle size={18} />{sp.hata}</div>}
                {sp.tesekkur && guest && <Thanks g={guest} v={v} slug={e.slug} />}
                {(closed || sp.kapali) && canAnswer && <div className="alert alert-error"><AlertCircle size={18} />Bildirim süresi doldu. Lütfen davet edenle iletişime geçin.</div>}
                {guest && closed && <p className="sx-now">Durumunuz: {statusChip}</p>}

                {guest && !closed && (
                  <form action={applyRespond.bind(null, guest.token)} className="sx-answer-form">
                    <p className="sx-now">Şu anki durumunuz: {statusChip}</p>
                    {cats.length > 0 && (
                      <label className="field"><span>Kategoriniz</span>
                        <select name="category" defaultValue={guest.category ?? ""}>
                          <option value="">Seçmedim</option>
                          {cats.map((c, i) => <option key={c.id} value={c.id}>{c.title} · {catColor(i).label}</option>)}
                        </select>
                      </label>
                    )}
                    <div className="sx-choices">
                      <button name="status" value="katiliyor" className={`sx-choice yes${guest.status === "katiliyor" ? " on" : ""}`} aria-pressed={guest.status === "katiliyor"}>
                        <CheckCircle2 size={24} aria-hidden="true" /><span><b>Başvurumu yaptım</b><small>Formu doldurdum</small></span></button>
                      <button name="status" value="bekliyor" className="sx-choice later">
                        <Hourglass size={24} aria-hidden="true" /><span><b>Daha sonra</b><small>Henüz başvurmadım</small></span></button>
                      <button name="status" value="katilmiyor" className={`sx-choice no${guest.status === "katilmiyor" ? " on" : ""}`} aria-pressed={guest.status === "katilmiyor"}>
                        <X size={24} aria-hidden="true" /><span><b>Katılmayacağım</b><small>Bu yıl katılamıyorum</small></span></button>
                    </div>
                  </form>
                )}

                {!guest && !!e.open_rsvp && !closed && (
                  <form action={openApply.bind(null, e.slug)} className="sx-answer-form">
                    <label className="field"><span>Adınız Soyadınız</span><input type="text" name="name" required autoComplete="name" /></label>
                    <label className="field"><span>Telefon <small>(isteğe bağlı — hatırlatma için)</small></span><input type="tel" name="phone" placeholder="05xx xxx xx xx" autoComplete="tel" /></label>
                    {cats.length > 0 && (
                      <fieldset className="sx-fieldset"><legend>Kategoriniz</legend>
                        <div className="sx-cat-radios">
                          {cats.map((c, i) => (
                            <label key={c.id}><input type="radio" name="category" value={c.id} /><CatChip c={c} i={i} /><span>{c.title}</span></label>
                          ))}
                        </div>
                      </fieldset>
                    )}
                    <fieldset className="sx-fieldset"><legend>Durumunuz</legend>
                      <div className="sx-radios">
                        <label className="yes"><input type="radio" name="status" value="katiliyor" defaultChecked /><CheckCircle2 size={22} aria-hidden="true" /> Başvurumu yaptım</label>
                        <label className="later"><input type="radio" name="status" value="bekliyor" /><Hourglass size={22} aria-hidden="true" /> Daha sonra başvuracağım</label>
                        <label className="no"><input type="radio" name="status" value="katilmiyor" /><X size={22} aria-hidden="true" /> Katılmayacağım</label>
                      </div>
                    </fieldset>
                    <button className="btn btn-grad btn-lg btn-block">Bildir</button>
                  </form>
                )}
                {canAnswer && e.rsvp_deadline && !closed && <p className="hint sx-hint">Lütfen {formatDate(e.rsvp_deadline, false)} tarihine kadar bildiriniz.</p>}
              </div>
            </li>
          </ol>

          {x.examDay.length > 0 && (
            <div className="sx-card sx-examday">
              <h3><CalendarDays size={20} aria-hidden="true" /> Sınav günü unutmayın{v.exam ? ` · ${shortDate(v.exam.date)}` : ""}</h3>
              <ul>{x.examDay.map((t, i) => <li key={i}><Check size={18} aria-hidden="true" />{t}</li>)}</ul>
            </div>
          )}
          {x.rulesUrl && (
            <a className="sx-card sx-rules" href={x.rulesUrl} target="_blank" rel="noopener noreferrer">
              <FileText size={22} aria-hidden="true" /><span><b>Yarışma şartnamesi</b><small>Tüm kurallar ve ayrıntılar (PDF)</small></span><ExternalLink size={18} aria-hidden="true" />
            </a>
          )}
        </section>
      </SinavTabs>

      <p className="powered">Bu davetiye <a href="/">Davetmatik</a> ile hazırlandı</p>
      {url && !v.applicationsClosed && !applied && <StickyApply href={url} sub={ctaSub} />}
    </main>
  );
}

/** Status line for a guest who applied; past dates are told in the past tense. */
function appliedText(tl: ReturnType<typeof timeline>, v: ReturnType<typeof sinavView>) {
  const yer = tl.find((t) => t.kind === "yer-ilan");
  const examPast = v.examDays !== null && v.examDays < 0;
  return (
    <>
      {yer && !examPast ? (yer.state === "past"
        ? <>Sınav yerleri <b>{shortDate(yer.date)}</b> itibarıyla bildirildi; resmî siteden kontrol edin. </>
        : <>Sınav yerleri <b>{shortDate(yer.date)}</b> itibarıyla bildirilecek. </>) : null}
      {v.exam ? (examPast
        ? <>Sınav <b>{dateTime(v.exam)}</b> tarihinde yapıldı.{v.result ? <> Sonuçlar: <b>{shortDate(v.result.date)}</b>.</> : null}</>
        : <>Sınav: <b>{dateTime(v.exam)}</b>.</>) : null}
    </>
  );
}

function Thanks({ g, v, slug }: { g: Guest; v: ReturnType<typeof sinavView>; slug: string }) {
  if (g.status === "katiliyor") return (
    <div className="sx-thanks yes" role="status">
      <span className="big" aria-hidden="true"><CheckCircle2 size={30} /></span>
      <b>Tebrikler, başvurunuzu not ettik!</b>
      <p>Sınav yeriniz açıklandığında kontrol etmeyi unutmayın.{v.exam ? <> Sınav: <b>{dateTime(v.exam)}</b>.</> : null}</p>
      {v.exam && (v.examDays ?? 0) >= 0 && <a className="btn" href={`/d/${slug}/takvim`}><CalendarPlus size={16} /> Sınavı takvime ekle</a>}
    </div>
  );
  if (g.status === "katilmiyor") return (
    <div className="sx-thanks no" role="status">
      <span className="big" aria-hidden="true"><X size={30} /></span>
      <b>Bildiriminiz alındı</b>
      <p>Fikriniz değişirse bu sayfadan tekrar bildirebilirsiniz.</p>
    </div>
  );
  return (
    <div className="sx-thanks later" role="status">
      <span className="big" aria-hidden="true"><Hourglass size={30} /></span>
      <b>Tamam, sonra başvurabilirsiniz</b>
      <p>{v.deadline ? <>Son başvuru <b>{shortDate(v.deadline.date)}</b>{v.deadlineDays !== null && v.deadlineDays >= 0 ? ` (${daysLeft(v.deadlineDays).toLocaleLowerCase("tr-TR")})` : ""}. </> : null}Başvurduktan sonra buraya dönüp &quot;Başvurumu yaptım&quot;a dokunun.</p>
    </div>
  );
}
