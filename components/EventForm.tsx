import { BookOpen, Building2, ImagePlus, CalendarDays, ListChecks, Palette, PartyPopper } from "lucide-react";
import type { EventRow, User } from "@/lib/db";
import { EVENT_TYPES } from "@/lib/util";
import { DEFAULT_THEME, THEMES } from "@/lib/themes";
import { MAX_CATEGORIES, MAX_MILESTONES, MILESTONE_KINDS, SIYER_2027, parseSinav, prizeTablesToText, prizeTotal } from "@/lib/sinav";
import { catColor } from "@/lib/catColors";
import EventIcon from "./EventIcon";

/** Ready-made starting points for a new event (?sablon=...). */
export const PRESETS = {
  siyer2027: {
    type: "sinav", name1: SIYER_2027.name, date: SIYER_2027.date, time: SIYER_2027.time, theme: "zumrut",
    external_url: SIYER_2027.external_url, extra_json: JSON.stringify(SIYER_2027.extra), rsvp_deadline: "2027-01-22",
    message: "Peygamber Efendimizin (s.a.v.) hayatını okuyup yarışalım. Kategorinize uygun kitabı okuyun, başvurunuzu son tarihten önce yapın.",
  },
} satisfies Record<string, Partial<EventRow>>;

export default function EventForm({ user, e: existing, preset, action, submit }: {
  user: User; e?: EventRow; preset?: keyof typeof PRESETS; action: (fd: FormData) => void | Promise<void>; submit: React.ReactNode;
}) {
  const firma = user.account_type === "firma";
  const e: Partial<EventRow> | undefined = existing ?? (preset ? PRESETS[preset] : undefined);
  const sx = parseSinav(e?.extra_json);
  return (
    <form action={action} className="grid" style={{ gap: 18 }}>
      <nav className="form-nav" aria-label="Form bölümleri">
        <a href="#f-tur" className="fn-brand">Tür</a>
        <a href="#f-sinav" className="fn-green only-sinav-inline">Sınav</a>
        {firma && <a href="#f-musteri" className="fn-blue">Müşteri</a>}
        <a href="#f-bilgi" className="fn-amber">Bilgiler</a>
        <a href="#f-tema" className="fn-pink">Tema</a>
        <a href="#f-lcv" className="fn-teal">LCV</a>
      </nav>
      <div className="card fsec fsec-brand" id="f-tur" data-tour="type">
        <h2><span className="icon-tile"><PartyPopper size={18} /></span> Etkinlik türü</h2>
        <div className="type-grid">
          {Object.entries(EVENT_TYPES).map(([k, v]) => (
            <label key={k}><input type="radio" name="type" value={k} defaultChecked={(e?.type ?? "dugun") === k} /><EventIcon type={k} size={22} />{v.label}</label>
          ))}
        </div>
      </div>

      <div className="card fsec fsec-green only-sinav" id="f-sinav" data-tour="sinav">
        <h2><span className="icon-tile green"><BookOpen size={18} /></span> Sınav / yarışma bilgileri</h2>
        <label className="field"><span>Başvuru formu linki <small>(davetiyedeki &quot;Başvuru formuna git&quot; butonu buraya açılır)</small></span>
          <input type="url" name="external_url" defaultValue={e?.external_url ?? ""} placeholder="https://…/basvuru-formu.html" /></label>
        <div className="row">
          <label className="field"><span>Düzenleyen kurum</span><input type="text" name="sx_organizer" defaultValue={sx.organizer ?? ""} placeholder="ör. … Vakfı" /></label>
          <label className="field"><span>Şartname linki <small>(isteğe bağlı)</small></span><input type="url" name="sx_rules" defaultValue={sx.rulesUrl ?? ""} /></label>
        </div>
        <div className="field"><span>Kategoriler <small>(başlığı boş bırakılan satır kaydedilmez)</small></span>
          <div className="cat-rows">
            {Array.from({ length: Math.min(MAX_CATEGORIES, Math.max(4, sx.categories.length + 1)) }, (_, i) => {
              const c = sx.categories[i]; const col = catColor(i);
              return (
                <fieldset key={i} className="cat-row" style={{ "--c": col.ring, "--c-bg": col.bg, "--c-fg": col.fg } as React.CSSProperties}>
                  <legend><b>{i + 1}</b>{col.label}</legend>
                  {c && <input type="hidden" name={`cat_${i}_id`} value={c.id} />}
                  <input type="text" name={`cat_${i}_title`} defaultValue={c?.title ?? ""} placeholder={`${i + 1}. Kategori`} aria-label={`${i + 1}. kategori başlığı`} />
                  <input type="text" name={`cat_${i}_who`} defaultValue={c?.who ?? ""} placeholder="Kimler katılabilir (ör. 4. ve 5. sınıflar)" aria-label="Kimler katılabilir" />
                  <input type="text" name={`cat_${i}_book`} defaultValue={c?.book ?? ""} placeholder="Kitap (Yazar — Kitap adı)" aria-label="Kitap" />
                  <div className="cat-row-2">
                    <input type="text" name={`cat_${i}_format`} defaultValue={c?.format ?? ""} placeholder="Sınav biçimi (60 soru · 90 dk)" aria-label="Sınav biçimi" />
                    <input type="text" name={`cat_${i}_prize`} defaultValue={c?.prize ?? ""} placeholder="Ödül (ör. 4 umre + 150 ödül)" aria-label="Ödül" />
                  </div>
                  <details className="cat-more">
                    <summary><ImagePlus size={16} aria-hidden="true" /> Afiş ve ödül listesi
                      <small>{c?.posters?.length ? `${c.posters.length} afiş` : "afiş yok"}{c?.prizeTables?.length ? ` · ${c.prizeTables.reduce((n, t) => n + prizeTotal(t), 0)} ödül` : ""}</small></summary>
                    {!!c?.posters?.length && (
                      <div className="cat-posters">
                        {c.posters.map((p) => (
                          <label key={p.src} className="cat-poster">
                            <input type="hidden" name={`cat_${i}_poster`} value={JSON.stringify(p)} />
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={p.thumb ?? p.src} alt={`${c.title}${p.label ? " — " + p.label : ""} afişi`} loading="lazy" />
                            {p.label && <span className="cat-poster-label">{p.label}</span>}
                            <span className="cat-poster-del"><input type="checkbox" name={`cat_${i}_poster_del`} value={p.src} /> Kaldır</span>
                          </label>
                        ))}
                      </div>
                    )}
                    <div className="cat-upload">
                      <input type="file" name={`cat_${i}_poster_new`} accept="image/jpeg,image/png,image/webp" multiple aria-label="Afiş yükle" />
                      <input type="text" name={`cat_${i}_poster_label`} placeholder="Alt grup (isteğe bağlı, ör. 6. sınıf)" aria-label="Yüklenen afişin alt grubu" />
                    </div>
                    <label className="cat-prizes"><span>Ödül listesi <small>(her satıra: Ödül | Adet | Not — alt grup için &quot;## 6. sınıf&quot; başlığı)</small></span>
                      <textarea name={`cat_${i}_prizes`} rows={6} defaultValue={prizeTablesToText(c?.prizeTables)} placeholder={"Dizüstü Bilgisayar | 2\nTablet | 10 | 8 inç\nUmre | 4"} /></label>
                  </details>
                </fieldset>
              );
            })}
          </div>
        </div>
        <div className="field"><span>Önemli tarihler <small>(&quot;Son başvuru&quot; ve &quot;Sınav günü&quot; davetiyede geri sayım olur)</small></span>
          <div className="ms-rows">
            {Array.from({ length: Math.min(MAX_MILESTONES, Math.max(4, sx.milestones.length + 1)) }, (_, i) => {
              const m = sx.milestones[i];
              return (
                <div key={i} className={`ms-row ms-${m?.kind ?? "bos"}`}>
                  <input type="date" name={`ms_${i}_date`} defaultValue={m?.date ?? ""} aria-label="Tarih" />
                  <input type="time" name={`ms_${i}_time`} defaultValue={m?.time ?? ""} aria-label="Saat (isteğe bağlı)" />
                  <select name={`ms_${i}_kind`} defaultValue={m?.kind ?? "diger"} aria-label="Tarih türü">
                    {MILESTONE_KINDS.map((k) => <option key={k.id} value={k.id}>{k.label}</option>)}
                  </select>
                  <input type="text" name={`ms_${i}_label`} defaultValue={m?.label ?? ""} placeholder="Açıklama (ör. Son başvuru günü)" aria-label="Açıklama" />
                </div>
              );
            })}
          </div>
        </div>
        <label className="field"><span>Ödüller <small>(tek satır özet)</small></span><input type="text" name="sx_prizes" defaultValue={sx.prizes ?? ""} /></label>
        <div className="row">
          <label className="field"><span>Başvurudan önce hazır olsun <small>(her satıra bir madde)</small></span><textarea name="sx_checklist" rows={6} defaultValue={sx.checklist.join("\n")} /></label>
          <label className="field"><span>Sınav günü hatırlatmaları <small>(her satıra bir madde)</small></span><textarea name="sx_examday" rows={6} defaultValue={sx.examDay.join("\n")} /></label>
        </div>
      </div>

      {firma && (
        <div className="card fsec fsec-blue" id="f-musteri">
          <h2><span className="icon-tile blue"><Building2 size={18} /></span> Müşteri bilgisi</h2>
          <div className="row">
            <label className="field"><span>Müşteri adı</span><input type="text" name="client_name" defaultValue={e?.client_name ?? ""} placeholder="ör. Ayşe Yılmaz" /></label>
            <label className="field"><span>Müşteri telefonu</span><input type="tel" name="client_phone" defaultValue={e?.client_phone ?? ""} placeholder="05xx xxx xx xx" /></label>
          </div>
          <p className="hint" style={{ margin: 0 }}>Sadece sizin panelinizde görünür, davetiyede gösterilmez.</p>
        </div>
      )}

      <div className="card fsec fsec-amber" id="f-bilgi" data-tour="info">
        <h2><span className="icon-tile amber"><CalendarDays size={18} /></span> Davetiye bilgileri</h2>
        <div className="row">
          <label className="field"><span>İsim <small>(gelin / çocuk / kutlanan / etkinlik adı)</small></span><input type="text" name="name1" required defaultValue={e?.name1 ?? ""} placeholder="Ayşe" /></label>
          <label className="field"><span>2. isim <small>(düğün, nişan, söz için)</small></span><input type="text" name="name2" defaultValue={e?.name2 ?? ""} placeholder="Mehmet" /></label>
        </div>
        <div className="row">
          <label className="field"><span>Tarih</span><input type="date" name="date" defaultValue={e?.date ?? ""} /></label>
          <label className="field"><span>Saat</span><input type="time" name="time" defaultValue={e?.time ?? ""} /></label>
        </div>
        <div className="row">
          <label className="field"><span>Mekân adı</span><input type="text" name="place" defaultValue={e?.place ?? ""} placeholder="Çırağan Sarayı" /></label>
          <label className="field"><span>Adres <small>(yol tarifi için)</small></span><input type="text" name="address" defaultValue={e?.address ?? ""} placeholder="Çırağan Cd. No:32, Beşiktaş / İstanbul" /></label>
        </div>
        <label className="field"><span>Davet mesajı <small>(boş bırakırsanız etkinliğe uygun hazır mesaj kullanılır)</small></span><textarea name="message" defaultValue={e?.message ?? ""} /></label>
        <label className="field" style={{ marginBottom: 0 }}><span>Davet eden</span><input type="text" name="family" defaultValue={e?.family ?? ""} placeholder="Yılmaz ve Demir Aileleri" /></label>
      </div>

      <div className="card fsec fsec-pink" id="f-tema" data-tour="theme">
        <h2><span className="icon-tile pink"><Palette size={18} /></span> Tema ve zemin</h2>
        <div className="theme-grid">
          {THEMES.map((t) => (
            <label key={t.id}>
              <input type="radio" name="theme" value={t.id} defaultChecked={(e?.theme ?? DEFAULT_THEME) === t.id} />
              <div className={`tp-prev theme-${t.id} theme-bg`} />
              <div className="tp-dots">{t.swatch.map((c) => <i key={c} style={{ background: c }} />)}</div>
              <div className="tp-text"><b>{t.label}</b><span>{t.hint}</span></div>
            </label>
          ))}
        </div>
      </div>

      <div className="card fsec fsec-teal" id="f-lcv" data-tour="rsvp">
        <h2><span className="icon-tile teal"><ListChecks size={18} /></span> Katılım bildirimi (LCV)</h2>
        <label className="field"><span>Son cevap tarihi <small>(isteğe bağlı)</small></span><input type="date" name="rsvp_deadline" defaultValue={e?.rsvp_deadline ?? ""} style={{ maxWidth: 260 }} /></label>
        <label className="switch-card"><input type="checkbox" name="open_rsvp" defaultChecked={!!e?.open_rsvp} />
          <span><b>Açık LCV linki</b><br /><span className="small muted">Listede olmayan kişiler de genel linkten adını yazıp katılım bildirebilsin. WhatsApp grubu veya Instagram paylaşımı için idealdir.</span></span></label>
      </div>

      <div><button className="btn btn-grad btn-lg" data-tour="submit">{submit}</button></div>
    </form>
  );
}
