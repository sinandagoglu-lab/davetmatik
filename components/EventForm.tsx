import { BookOpen, Building2, CalendarDays, ListChecks, Palette, PartyPopper } from "lucide-react";
import type { EventRow, User } from "@/lib/db";
import { EVENT_TYPES } from "@/lib/util";
import { DEFAULT_THEME, THEMES } from "@/lib/themes";
import { SIYER_2027, categoriesToText, milestonesToText, parseSinav } from "@/lib/sinav";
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
      <div className="card" data-tour="type">
        <h2><span className="icon-tile"><PartyPopper size={18} /></span> Etkinlik türü</h2>
        <div className="type-grid">
          {Object.entries(EVENT_TYPES).map(([k, v]) => (
            <label key={k}><input type="radio" name="type" value={k} defaultChecked={(e?.type ?? "dugun") === k} /><EventIcon type={k} size={22} />{v.label}</label>
          ))}
        </div>
      </div>

      <div className="card only-sinav" data-tour="sinav">
        <h2><span className="icon-tile green"><BookOpen size={18} /></span> Sınav / yarışma bilgileri</h2>
        <label className="field"><span>Başvuru formu linki <small>(davetiyedeki &quot;Başvuru formuna git&quot; butonu buraya açılır)</small></span>
          <input type="url" name="external_url" defaultValue={e?.external_url ?? ""} placeholder="https://…/basvuru-formu.html" /></label>
        <div className="row">
          <label className="field"><span>Düzenleyen kurum</span><input type="text" name="sx_organizer" defaultValue={sx.organizer ?? ""} placeholder="ör. … Vakfı" /></label>
          <label className="field"><span>Şartname linki <small>(isteğe bağlı)</small></span><input type="url" name="sx_rules" defaultValue={sx.rulesUrl ?? ""} /></label>
        </div>
        <label className="field"><span>Kategoriler <small>(her satıra bir kategori: Başlık | Kimler | Kitap | Sınav biçimi | Ödül)</small></span>
          <textarea name="sx_categories" rows={4} defaultValue={categoriesToText(sx.categories)} placeholder="1. Kategori | 4. ve 5. sınıflar | Yazar — Kitap adı | 60 soru · 90 dk | 400 ödül" /></label>
        <label className="field"><span>Önemli tarihler <small>(her satıra: YYYY-AA-GG [SS:DD] | Açıklama — &quot;Son başvuru&quot; ve &quot;Sınav günü&quot; geri sayım olur)</small></span>
          <textarea name="sx_milestones" rows={4} defaultValue={milestonesToText(sx.milestones)} placeholder={"2027-01-22 | Son başvuru günü\n2027-02-14 11:00 | Sınav günü"} /></label>
        <label className="field"><span>Ödüller <small>(tek satır özet)</small></span><input type="text" name="sx_prizes" defaultValue={sx.prizes ?? ""} /></label>
        <div className="row">
          <label className="field"><span>Başvurudan önce hazır olsun <small>(her satıra bir madde)</small></span><textarea name="sx_checklist" rows={4} defaultValue={sx.checklist.join("\n")} /></label>
          <label className="field"><span>Sınav günü hatırlatmaları <small>(her satıra bir madde)</small></span><textarea name="sx_examday" rows={4} defaultValue={sx.examDay.join("\n")} /></label>
        </div>
      </div>

      {firma && (
        <div className="card">
          <h2><span className="icon-tile blue"><Building2 size={18} /></span> Müşteri bilgisi</h2>
          <div className="row">
            <label className="field"><span>Müşteri adı</span><input type="text" name="client_name" defaultValue={e?.client_name ?? ""} placeholder="ör. Ayşe Yılmaz" /></label>
            <label className="field"><span>Müşteri telefonu</span><input type="tel" name="client_phone" defaultValue={e?.client_phone ?? ""} placeholder="05xx xxx xx xx" /></label>
          </div>
          <p className="hint" style={{ margin: 0 }}>Sadece sizin panelinizde görünür, davetiyede gösterilmez.</p>
        </div>
      )}

      <div className="card" data-tour="info">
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

      <div className="card" data-tour="theme">
        <h2><span className="icon-tile"><Palette size={18} /></span> Tema ve zemin</h2>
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

      <div className="card" data-tour="rsvp">
        <h2><span className="icon-tile green"><ListChecks size={18} /></span> Katılım bildirimi (LCV)</h2>
        <label className="field"><span>Son cevap tarihi <small>(isteğe bağlı)</small></span><input type="date" name="rsvp_deadline" defaultValue={e?.rsvp_deadline ?? ""} style={{ maxWidth: 260 }} /></label>
        <label className="switch-card"><input type="checkbox" name="open_rsvp" defaultChecked={!!e?.open_rsvp} />
          <span><b>Açık LCV linki</b><br /><span className="small muted">Listede olmayan kişiler de genel linkten adını yazıp katılım bildirebilsin. WhatsApp grubu veya Instagram paylaşımı için idealdir.</span></span></label>
      </div>

      <div><button className="btn btn-grad btn-lg" data-tour="submit">{submit}</button></div>
    </form>
  );
}
