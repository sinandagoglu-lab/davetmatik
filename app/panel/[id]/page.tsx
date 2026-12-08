import Link from "next/link";
import {
  AlertCircle, ArrowLeft, ArrowRight, Check, CheckCircle2, ClipboardPaste, Clock, Copy, Download, Eye,
  ExternalLink, Image as ImageIcon, Link2, MessageCircle, Palette, Pencil, Phone, Plus, Search, Send,
  Share2, Trash2, UserCheck, UserX, Users,
} from "lucide-react";
import TopBar from "@/components/TopBar";
import EventIcon from "@/components/EventIcon";
import { Tip, Tour } from "@/components/Guide";
import { users } from "@/lib/repo/users";
import { TIPS, TOURS } from "@/lib/guide";
import { CopyButton, ConfirmSubmit, StatusSelect } from "@/components/ClientBits";
import { requireUser } from "@/lib/auth";
import { baseUrl, ownedEvent } from "@/lib/server";
import { guests } from "@/lib/repo/guests";
import { EVENT_TYPES, daysUntil, eventNames, formatDate, formatPhone } from "@/lib/util";
import { addGuest, deleteGuest, importGuests, setGuestStatus } from "@/app/actions/guests";

export const metadata = { title: "Etkinlik paneli" };

const STATUS: Record<string, [string, string]> = {
  katiliyor: ["Katılıyor", "b-yes"], katilmiyor: ["Katılmıyor", "b-no"], bekliyor: ["Bekliyor", "b-wait"],
};

function when(ts: string | null) {
  if (!ts) return "";
  return new Date(ts.replace(" ", "T") + "Z").toLocaleString("tr-TR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
}
function initials(s: string) {
  return s.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]?.toLocaleUpperCase("tr-TR")).join("");
}

export default async function EventPanel({ params, searchParams }: {
  params: Promise<{ id: string }>; searchParams: Promise<{ ok?: string; hata?: string; s?: string; q?: string }>;
}) {
  const user = await requireUser();
  const { id } = await params;
  const sp = await searchParams;
  const e = ownedEvent(user, id);
  const base = await baseUrl();
  const publicUrl = `${base}/d/${e.slug}`;
  const all = guests.list(e.id);

  const yes = all.filter((g) => g.status === "katiliyor");
  const no = all.filter((g) => g.status === "katilmiyor");
  const wait = all.filter((g) => g.status === "bekliyor");
  const unsent = all.filter((g) => !g.sent_at && !g.self_registered);
  const people = yes.reduce((a, g) => a + g.attending_count, 0);
  const invitedPeople = all.reduce((a, g) => a + g.max_people, 0);
  const pct = (n: number) => (all.length ? (n / all.length) * 100 : 0);
  const respRate = all.length ? Math.round(((yes.length + no.length) / all.length) * 100) : 0;

  const filter = sp.s ?? "tumu";
  const q = (sp.q ?? "").trim().toLocaleLowerCase("tr-TR");
  let list = filter === "tumu" ? all : filter === "gonderilmedi" ? unsent : all.filter((g) => g.status === filter);
  if (q) list = list.filter((g) => (g.name + " " + (g.phone ?? "")).toLocaleLowerCase("tr-TR").includes(q));
  const d = daysUntil(e.date);
  const tabs: [string, string, number][] = [
    ["tumu", "Tümü", all.length], ["katiliyor", "Katılıyor", yes.length], ["katilmiyor", "Katılmıyor", no.length],
    ["bekliyor", "Bekliyor", wait.length], ["gonderilmedi", "Gönderilmedi", unsent.length],
  ];

  // Guidance: what should the user do next?
  const steps = [
    { done: !!e.has_image, title: "Davetiyeni tasarla", text: "Şablon seç, fotoğrafını ekle, yazıları yerleştir.", href: `/panel/${e.id}/tasarim`, cta: e.has_image ? "Tasarımı düzenle" : "Tasarla", Icon: Palette },
    { done: all.length > 0, title: "Davetlileri ekle", text: "Tek tek ya da Excel'den toplu yapıştır.", href: "#ekle", cta: all.length ? `${all.length} davetli` : "Davetli ekle", Icon: Users },
    { done: all.length > 0 && unsent.length === 0, title: "WhatsApp'tan gönder", text: "Her davetliye kişiye özel linkini gönder.", href: `/panel/${e.id}?s=gonderilmedi#davetliler`, cta: !all.length ? "Önce davetli ekleyin" : unsent.length ? `${unsent.length} kişi gönderilmedi` : "Hepsi gönderildi", Icon: Send },
    { done: all.length > 0 && wait.length === 0, title: "Cevapları takip et", text: "Gelmeyenleri hatırlat, sayıyı netleştir.", href: `/panel/${e.id}?s=bekliyor#davetliler`, cta: !all.length ? "Gönderimden sonra" : wait.length ? `${wait.length} cevap bekleniyor` : "Tüm cevaplar geldi", Icon: CheckCircle2 },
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
                {d !== null && d >= 0 && <span className="badge b-brand plain"><Clock size={12} /> {d === 0 ? "Bugün!" : `${d} gün kaldı`}</span>}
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
        <div data-tour="stats">
        <div className="grid grid-4">
          <div className="stat"><span className="icon-tile green"><UserCheck size={20} /></span><div><div className="n" style={{ color: "var(--green)" }}>{people}</div><div className="l">Kişi katılıyor · {yes.length} davetli</div></div></div>
          <div className="stat"><span className="icon-tile red"><UserX size={20} /></span><div><div className="n" style={{ color: "var(--red)" }}>{no.length}</div><div className="l">Katılmıyor</div></div></div>
          <div className="stat"><span className="icon-tile amber"><Clock size={20} /></span><div><div className="n" style={{ color: "var(--amber)" }}>{wait.length}</div><div className="l">Cevap bekleniyor</div></div></div>
          <div className="stat"><span className="icon-tile blue"><Users size={20} /></span><div><div className="n">{all.length}</div><div className="l">Davetli · en fazla {invitedPeople} kişi</div></div></div>
        </div>
        <div style={{ margin: "14px 0 22px" }}>
          <div className="progress">
            <i style={{ width: `${pct(yes.length)}%`, background: "var(--green)" }} />
            <i style={{ width: `${pct(no.length)}%`, background: "var(--red)" }} />
            <i style={{ width: `${pct(wait.length)}%`, background: "#fcd34d" }} />
          </div>
          <div className="legend">
            <span><i style={{ background: "var(--green)" }} /> Katılıyor</span>
            <span><i style={{ background: "var(--red)" }} /> Katılmıyor</span>
            <span><i style={{ background: "#fcd34d" }} /> Bekliyor</span>
            <span style={{ marginLeft: "auto", fontWeight: 700, color: "var(--ink)" }}>Cevap oranı %{respRate}</span>
          </div>
        </div>
        </div>

        <div className="grid grid-2" style={{ marginBottom: 18 }}>
          <div className="card" id="ekle" data-tour="add">
            <h2><span className="icon-tile"><Plus size={18} /></span> Davetli ekle</h2>
            <form action={addGuest.bind(null, e.id)}>
              <div className="row">
                <label className="field" style={{ flex: 2 }}><span>Ad Soyad / Aile</span><input type="text" name="name" required placeholder="Yılmaz Ailesi" /></label>
                <label className="field" style={{ flex: 2 }}><span>Telefon</span><input type="tel" name="phone" placeholder="05xx xxx xx xx" /></label>
                <label className="field" style={{ flex: 1 }}><span>Kişi</span><input type="number" name="max_people" min={1} max={20} defaultValue={2} /></label>
              </div>
              <button className="btn btn-primary"><Plus size={16} /> Ekle</button>
            </form>
            <details className="box" style={{ marginTop: 16 }}>
              <summary><ClipboardPaste size={16} /> Toplu ekle — Excel'den kopyala, yapıştır</summary>
              <form action={importGuests.bind(null, e.id)} style={{ marginTop: 10 }}>
                <textarea name="list" rows={6} placeholder={"Her satıra bir davetli:\nYılmaz Ailesi, 0532 111 22 33, 4\nAhmet Kaya, 05441112233, 2\nZeynep Demir"} />
                <p className="hint">Sırası: <b>Ad, telefon, kişi sayısı</b>. Telefon ve kişi sayısı isteğe bağlı. Excel sütunlarını doğrudan yapıştırabilirsiniz.</p>
                <button className="btn">Listeyi ekle</button>
              </form>
            </details>
          </div>

          <div className="card" data-tour="share">
            <h2><span className="icon-tile green"><Share2 size={18} /></span> Paylaş</h2>
            <div style={{ display: "flex", gap: 14, alignItems: "flex-start" }}>
              {e.has_image ? (
                <img src={`/gorsel/${e.slug}`} alt="" style={{ width: 84, borderRadius: 12, border: "1px solid var(--line)", flex: "none" }} />
              ) : (
                <Link href={`/panel/${e.id}/tasarim`} className="icon-tile" style={{ width: 84, height: 105, borderRadius: 12, flex: "none" }}><ImageIcon size={26} /></Link>
              )}
              <div style={{ minWidth: 0, flex: 1 }}>
                <p className="small muted" style={{ marginTop: 0 }}>
                  Genel link herkese aynı davetiyeyi gösterir
                  {e.open_rsvp ? <>; <b>açık LCV</b> açık, listede olmayanlar da katılım bildirebilir.</> : <>. Gruplarda paylaşmak için <Link href={`/panel/${e.id}/duzenle`}>açık LCV'yi</Link> açabilirsiniz.</>}
                </p>
                <div style={{ display: "flex", gap: 6 }}>
                  <div className="input-icon" style={{ flex: 1, minWidth: 0 }}><Link2 size={16} /><input type="text" readOnly value={publicUrl} /></div>
                  <CopyButton text={publicUrl} label={<><Copy size={15} /> Kopyala</>} className="btn" />
                </div>
              </div>
            </div>
            <div style={{ display: "flex", gap: 8, marginTop: 14, flexWrap: "wrap" }}>
              <a className="btn btn-wa btn-sm" target="_blank" href={`https://wa.me/?text=${encodeURIComponent(`${eventNames(e)}\n${EVENT_TYPES[e.type]?.title} 💌\n\n${publicUrl}`)}`}><MessageCircle size={15} /> WhatsApp grubuna paylaş</a>
              {e.has_image ? <a className="btn btn-sm" href={`/gorsel/${e.slug}`} download={`davetiye-${e.slug}.png`}><Download size={15} /> Görseli indir</a> : null}
              <Link className="btn btn-sm" href={`/panel/${e.id}/tasarim`}><Palette size={15} /> Tasarım</Link>
            </div>
            {e.rsvp_deadline && <p className="small muted" style={{ marginBottom: 0 }}>Son cevap tarihi: <b>{formatDate(e.rsvp_deadline, false)}</b></p>}
          </div>
        </div>

        {all.length > 0 && !guide["ipucu:telefon"] && <Tip id="ipucu:telefon">{TIPS["ipucu:telefon"]}</Tip>}
        {yes.length + no.length > 0 && !guide["ipucu:excel"] && <Tip id="ipucu:excel">{TIPS["ipucu:excel"]}</Tip>}
        <div className="card" id="davetliler" data-tour="guests">
          <div className="card-head">
            <h2><span className="icon-tile blue"><Users size={18} /></span> Davetliler</h2>
            <form className="input-icon" style={{ marginLeft: "auto", width: 260, maxWidth: "100%" }}>
              <input type="hidden" name="s" value={filter} />
              <Search size={16} />
              <input type="search" name="q" defaultValue={sp.q ?? ""} placeholder="İsim veya telefon ara" />
            </form>
          </div>
          <div className="tabs" style={{ marginBottom: 16 }}>
            {tabs.map(([k, l, n]) => (
              <Link key={k} href={`/panel/${e.id}?s=${k}#davetliler`} className={`tab ${filter === k ? "on" : ""}`}>{l} <span className="count">{n}</span></Link>
            ))}
          </div>
          {list.length === 0 ? (
            <div className="empty">{all.length === 0 ? "Henüz davetli eklenmedi. Yukarıdan tek tek ya da Excel'den toplu ekleyebilirsiniz." : "Bu filtrede davetli yok."}</div>
          ) : (
            <div className="table-wrap">
              <table className="list">
                <thead><tr><th>Davetli</th><th>Durum</th><th>Takip</th><th style={{ textAlign: "right" }}>İşlemler</th></tr></thead>
                <tbody>
                  {list.map((g) => (
                    <tr key={g.id}>
                      <td>
                        <div className="guest-cell">
                          <span className="avatar">{initials(g.name)}</span>
                          <div style={{ minWidth: 0 }}>
                            <b>{g.name}</b>
                            <div className="tiny muted" style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                              {g.phone && <span><Phone size={11} style={{ verticalAlign: -1 }} /> {formatPhone(g.phone)}</span>}
                              <span>{g.max_people} kişilik davet</span>
                              {g.self_registered ? <span className="badge b-brand plain" style={{ padding: "0 7px" }}>Açık linkten</span> : null}
                            </div>
                            {g.note && <div className="small" style={{ marginTop: 4, color: "var(--ink-2)" }}><MessageCircle size={12} style={{ verticalAlign: -1 }} /> {g.note}</div>}
                          </div>
                        </div>
                      </td>
                      <td>
                        <div style={{ display: "flex", flexDirection: "column", gap: 6, alignItems: "flex-start" }}>
                          <span className={`badge ${STATUS[g.status][1]}`}>{STATUS[g.status][0]}{g.status === "katiliyor" ? ` · ${g.attending_count} kişi` : ""}</span>
                          <form action={setGuestStatus.bind(null, e.id, g.id)}>
                            <StatusSelect status={g.status} count={g.attending_count} max={g.max_people} />
                          </form>
                        </div>
                      </td>
                      <td>
                        <div className="track">
                          {g.sent_at ? <span><Send size={12} /> Gönderildi · {when(g.sent_at)}</span> : !g.self_registered && <span>Henüz gönderilmedi</span>}
                          {g.viewed_at && <span><Eye size={12} /> Açtı · {when(g.viewed_at)}</span>}
                          {g.responded_at && <span style={{ color: "var(--green)" }}><Check size={12} /> Cevapladı · {when(g.responded_at)}</span>}
                        </div>
                      </td>
                      <td>
                        <div className="cell-actions">
                          {g.phone && <a className="btn btn-sm btn-wa" target="_blank" href={`/panel/${e.id}/wa/${g.id}`} title="WhatsApp ile gönder"><MessageCircle size={14} /> {g.sent_at ? "Tekrar" : "Gönder"}</a>}
                          <CopyButton text={`${publicUrl}?k=${g.token}`} label={<><Link2 size={14} /> Link</>} />
                          <a className="btn btn-sm icon-btn" href={`${publicUrl}?k=${g.token}&onizleme=1`} target="_blank" title="Davetliye özel sayfayı gör"><ExternalLink size={14} /></a>
                          <form action={deleteGuest.bind(null, e.id, g.id)}>
                            <ConfirmSubmit className="btn btn-sm icon-btn btn-danger" message={`${g.name} listeden silinsin mi?`}><Trash2 size={14} /></ConfirmSubmit>
                          </form>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>
    </>
  );
}
