import { Building2, CalendarDays, ListChecks, PartyPopper } from "lucide-react";
import type { EventRow, User } from "@/lib/db";
import { EVENT_TYPES } from "@/lib/util";
import EventIcon from "./EventIcon";

export default function EventForm({ user, e, action, submit }: {
  user: User; e?: EventRow; action: (fd: FormData) => void | Promise<void>; submit: React.ReactNode;
}) {
  const firma = user.account_type === "firma";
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
