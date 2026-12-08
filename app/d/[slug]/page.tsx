import type { Metadata } from "next";
import Link from "next/link";
import { AlertCircle, CalendarDays, CalendarPlus, Check, CheckCircle2, Flower2, MapPin, Navigation, PartyPopper, X } from "lucide-react";
import { notFound } from "next/navigation";
import { events } from "@/lib/repo/events";
import { guests } from "@/lib/repo/guests";
import { baseUrl } from "@/lib/server";
import { daysUntil, eventNames, eventTitle, formatDate, mapsUrl } from "@/lib/util";
import { openRespond, respond } from "@/app/actions/rsvp";
import { StickyRsvp } from "@/components/ClientBits";
import { themeClass, themeOf } from "@/lib/themes";
import SinavInvitation from "@/components/davetiye/SinavInvitation";
import { dateTime, sinavView } from "@/components/davetiye/sinav-view";

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ k?: string; tesekkur?: string; kapali?: string; hata?: string; degistir?: string; onizleme?: string; kategori?: string; kat?: string }>;
};

function loadEvent(slug: string) {
  const e = events.bySlug(slug);
  if (!e) notFound();
  return e;
}

/** Link preview for WhatsApp / Instagram. */
export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { slug } = await params;
  const sp = await searchParams;
  const e = loadEvent(slug);
  const base = await baseUrl();
  const title = `${eventNames(e)} · ${eventTitle(e)}`;
  let description = [formatDate(e.date), e.time, e.place].filter(Boolean).join(" · ") || e.message || "";
  let image = e.has_image ? `${base}/gorsel/${e.slug}` : null;
  if (e.type === "sinav") {
    const v = sinavView(e);
    // A guest's (or a ?kat= group link's) preview shows that category's prize poster.
    const catId = (sp.k ? guests.byToken(sp.k, e.id)?.category : null) ?? sp.kat;
    const poster = v.x.categories.find((c) => c.id === catId)?.posters?.[0];
    if (poster) image = base + (poster.thumb ?? poster.src);
    description = [v.deadline && `Son başvuru: ${dateTime({ date: v.deadline.date })}`, v.exam && `Sınav: ${dateTime(v.exam)}`]
      .filter(Boolean).join(" · ") || description;
  }
  return {
    title,
    description,
    robots: { index: false, follow: false },
    openGraph: {
      title, description, type: "website", locale: "tr_TR",
      ...(image ? { images: [{ url: image }] } : {}),
    },
  };
}

export default async function Invitation({ params, searchParams }: Props) {
  const { slug } = await params;
  const sp = await searchParams;
  const e = loadEvent(slug);
  const guest = sp.k
    ? guests.byToken(sp.k, e.id)
    : undefined;
  if (guest && !guest.viewed_at && !sp.onizleme) guests.markViewed(guest.id);

  const d = daysUntil(e.date);
  const map = mapsUrl(e);
  const closed = !!e.rsvp_deadline && new Date(e.rsvp_deadline + "T23:59:59") < new Date();
  const canRsvp = !!guest || !!e.open_rsvp;
  const answered = guest && guest.status !== "bekliyor";
  const showForm = canRsvp && !closed && (!answered || sp.degistir);
  const rootClass = `inv-body theme-bg ${themeClass(e.theme)}${themeOf(e.theme).dark ? " inv-dark" : " inv-light"}`;

  if (e.type === "sinav") {
    return (
      <div className={`${rootClass} inv-sx`}>
        <SinavInvitation e={e} guest={guest} sp={sp} closed={closed} />
      </div>
    );
  }

  return (
    <div className={rootClass}>
      <main className="inv">
        <div className="inv-hero">
        {e.has_image ? (
          <img className="inv-img" src={`/gorsel/${e.slug}?v=${encodeURIComponent(e.design_json?.length ?? 0)}`} alt={`${eventNames(e)} davetiyesi`} />
        ) : (
          <div className="inv-fallback">
            <div className="t">{eventTitle(e)}</div>
            <div className="n script">{eventNames(e)}</div>
            <div className="serif">{formatDate(e.date)}</div>
          </div>
        )}
        </div>

        <div className="greet">
          {guest ? (
            <><div className="hi">Sayın</div><div className="who serif">{guest.name}</div><div className="small muted" style={{ marginTop: 2 }}>{eventTitle(e)}</div></>
          ) : (
            <div className="who serif">{eventNames(e)}</div>
          )}
          <p style={{ margin: "10px 0 0" }}>{e.message}</p>
          {d !== null && d >= 0 && (
            <div className="countdown">
              {d === 0
                ? <div className="cd-main"><b><PartyPopper size={22} /></b><span>Bugün!</span></div>
                : <div className="cd-main"><b>{d}</b><span>gün kaldı</span></div>}
            </div>
          )}
        </div>

        <section className="inv-section">
          <div className="card" style={{ padding: "4px 18px" }}>
            <ul className="info-list">
              {e.date && (
                <li><span className="icon-tile"><CalendarDays size={19} /></span>
                  <div style={{ flex: 1 }}><div className="lbl">Tarih</div><b>{formatDate(e.date)}</b>{e.time && <div className="small muted">Saat {e.time}</div>}</div>
                  <a className="btn btn-sm" href={`/d/${e.slug}/takvim`}><CalendarPlus size={14} /> Takvime ekle</a>
                </li>
              )}
              {(e.place || e.address) && (
                <li><span className="icon-tile red"><MapPin size={19} /></span>
                  <div style={{ flex: 1, minWidth: 0 }}><div className="lbl">Mekân</div><b>{e.place}</b>{e.address && <div className="small muted">{e.address}</div>}</div>
                  {map && <a className="btn btn-sm" href={map} target="_blank" rel="noopener"><Navigation size={14} /> Yol tarifi</a>}
                </li>
              )}
              {e.family && (
                <li><span className="icon-tile amber"><Flower2 size={19} /></span><div><div className="lbl">Davet eden</div><b>{e.family}</b></div></li>
              )}
            </ul>
          </div>
        </section>

        {canRsvp && (
          <section className="inv-section" id="lcv">
            <div className="card">
              <div style={{ textAlign: "center", marginBottom: 14 }}>
                <div className="eyebrow">LCV</div>
                <h2 style={{ justifyContent: "center", margin: "4px 0 0", fontSize: 20 }}>Katılım bildirimi</h2>
              </div>
              {sp.hata && <div className="alert alert-error"><AlertCircle size={18} />{sp.hata}</div>}
              {sp.tesekkur && guest && (
                <div className="answer-box">
                  <span className={`big icon-tile ${guest.status === "katiliyor" ? "green" : "red"}`}>{guest.status === "katiliyor" ? <CheckCircle2 size={28} /> : <X size={28} />}</span>
                  {guest.status === "katiliyor"
                    ? <><b style={{ fontSize: 18 }}>Teşekkürler!</b><p className="muted" style={{ margin: "4px 0 14px" }}><b>{guest.attending_count} kişi</b> olarak katılımınızı aldık. Görüşmek üzere!</p></>
                    : <><b style={{ fontSize: 18 }}>Bildiriminiz alındı</b><p className="muted" style={{ margin: "4px 0 14px" }}>Sizi aramızda göremeyeceğimiz için üzgünüz.</p></>}
                </div>
              )}
              {closed && <div className="alert alert-error"><AlertCircle size={18} />Katılım bildirimi süresi doldu. Lütfen davet sahibiyle iletişime geçin.</div>}

              {answered && !sp.degistir && !sp.tesekkur && (
                <p style={{ textAlign: "center" }}>
                  Cevabınız: <span className={`badge ${guest.status === "katiliyor" ? "b-yes" : "b-no"}`}>
                    {guest.status === "katiliyor" ? `Katılıyorum · ${guest.attending_count} kişi` : "Katılamıyorum"}</span>
                </p>
              )}
              {answered && !sp.degistir && !closed && (
                <p style={{ textAlign: "center", margin: 0 }}>
                  <Link className="btn btn-sm" href={`/d/${e.slug}?k=${guest.token}&degistir=1#lcv`}>Cevabımı değiştir</Link>
                </p>
              )}

              {showForm && (
                <form action={guest ? respond.bind(null, guest.token) : openRespond.bind(null, e.slug)}>
                  {!guest && (
                    <>
                      <label className="field"><span>Adınız Soyadınız</span><input type="text" name="name" required /></label>
                      <label className="field"><span>Telefon <small>(isteğe bağlı)</small></span><input type="tel" name="phone" placeholder="05xx xxx xx xx" /></label>
                    </>
                  )}
                  <div className="rsvp-opts">
                    <label><input type="radio" name="status" value="katiliyor" defaultChecked={guest?.status !== "katilmiyor"} /><Check size={22} /> Katılıyorum</label>
                    <label><input type="radio" name="status" value="katilmiyor" defaultChecked={guest?.status === "katilmiyor"} /><X size={22} /> Katılamıyorum</label>
                  </div>
                  <label className="field">
                    <span>Kaç kişi katılacaksınız?{guest && guest.max_people > 1 ? ` (en fazla ${guest.max_people})` : ""}</span>
                    <select name="count" defaultValue={String(guest?.attending_count || (guest ? Math.min(guest.max_people, 2) : 1))}>
                      {Array.from({ length: guest ? guest.max_people : 10 }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{n} kişi</option>)}
                    </select>
                  </label>
                  <label className="field"><span>Not / iyi dilekleriniz <small>(isteğe bağlı)</small></span><textarea name="note" rows={3} defaultValue={guest?.note ?? ""} /></label>
                  <button className="btn btn-grad btn-lg btn-block">Cevabımı gönder</button>
                  {e.rsvp_deadline && <p className="hint" style={{ textAlign: "center" }}>Lütfen {formatDate(e.rsvp_deadline, false)} tarihine kadar bildiriniz.</p>}
                </form>
              )}
            </div>
          </section>
        )}

        <p className="powered">Bu davetiye <a href="/" className="grad-text">Davetmatik</a> ile hazırlandı</p>
        {showForm && !sp.hata && (
          <StickyRsvp />
        )}
      </main>
    </div>
  );
}
