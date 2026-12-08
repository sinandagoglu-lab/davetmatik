import Link from "next/link";
import {
  Check, ClipboardPaste, Clock, Copy, Download, ExternalLink, Eye, FileCheck2, Image as ImageIcon, Link2, MessageCircle,
  ListOrdered, Palette, Phone, Plus, Search, Send, Share2, Trash2, UserCheck, UserX, Users, X,
} from "lucide-react";
import { Tip } from "@/components/Guide";
import { TIPS } from "@/lib/guide";
import { AutoSelect, ConfirmSubmit, CopyButton, StatusSelect } from "@/components/ClientBits";
import { catColor } from "@/lib/catColors";
import { EVENT_TYPES, eventNames, formatDate, formatPhone } from "@/lib/util";
import { addGuest, deleteGuest, importGuests, setGuestCategory, setGuestStatus } from "@/app/actions/guests";
import { CatChip, StatusChip, catPos } from "./CatChip";
import { buildQueue } from "@/lib/sendQueue";
import { STATUS_COLOR, filterGuests, initials, panelHref, pct, when, type PanelData } from "./shared";

export default function GuestsTab({ d, sp, guide }: {
  d: PanelData; sp: { s?: string; q?: string; kat?: string }; guide: Record<string, unknown>;
}) {
  const { e, all, sinav, x, labels, publicUrl, yes, no, wait, unsent } = d;
  const cats = x?.categories ?? [];
  const people = yes.reduce((a, g) => a + g.attending_count, 0);
  const invitedPeople = all.reduce((a, g) => a + g.max_people, 0);
  const respRate = pct(yes.length + no.length, all.length);

  const filter = sp.s ?? "tumu";
  const kat = sinav ? sp.kat ?? "" : "";
  const q = (sp.q ?? "").trim().toLocaleLowerCase("tr-TR");
  const list = filterGuests(d, sp);
  const statusChips: [string, string, string | null][] = [
    ["tumu", "Tümü", null], ["katiliyor", labels.katiliyor, STATUS_COLOR.katiliyor], ["bekliyor", labels.bekliyor, STATUS_COLOR.bekliyor],
    ["katilmiyor", labels.katilmiyor, STATUS_COLOR.katilmiyor], ["gonderilmedi", "Gönderilmedi", "#c4bfd3"],
  ];
  const uncategorized = sinav ? all.filter((g) => !cats.some((c) => c.id === g.category)).length : 0;
  const href = (p: Record<string, string | undefined>) => panelHref(e.id, { s: filter === "tumu" ? undefined : filter, kat: kat || undefined, q: sp.q, ...p }, "#davetliler");
  const catOptions = cats.map((c, i) => ({ value: c.id, label: `${i + 1} · ${catColor(i).label}` }));

  return (
    <>
      <div data-tour="stats">
        <div className="grid grid-4">
          {sinav ? (
            <div className="stat"><span className="icon-tile green"><FileCheck2 size={20} /></span><div><div className="n" style={{ color: "var(--green)" }}>{yes.length}</div><div className="l">{labels.katiliyor} · %{pct(yes.length, all.length)}</div></div></div>
          ) : (
            <div className="stat"><span className="icon-tile green"><UserCheck size={20} /></span><div><div className="n" style={{ color: "var(--green)" }}>{people}</div><div className="l">Kişi katılıyor · {yes.length} davetli</div></div></div>
          )}
          <div className="stat"><span className="icon-tile red"><UserX size={20} /></span><div><div className="n" style={{ color: "var(--red)" }}>{no.length}</div><div className="l">{labels.katilmiyor}</div></div></div>
          <div className="stat"><span className="icon-tile amber"><Clock size={20} /></span><div><div className="n" style={{ color: "var(--amber)" }}>{wait.length}</div><div className="l">{labels.bekliyor}</div></div></div>
          <div className="stat"><span className="icon-tile blue"><Users size={20} /></span><div><div className="n">{all.length}</div><div className="l">{sinav ? `Davetli · ${unsent.length} gönderilmedi` : `Davetli · en fazla ${invitedPeople} kişi`}</div></div></div>
        </div>
        <div style={{ margin: "14px 0 22px" }}>
          <div className="progress" role="img" aria-label={`${labels.katiliyor} ${yes.length}, ${labels.katilmiyor} ${no.length}, ${labels.bekliyor} ${wait.length}`}>
            <i style={{ width: `${pct(yes.length, all.length)}%`, background: STATUS_COLOR.katiliyor }} />
            <i style={{ width: `${pct(no.length, all.length)}%`, background: STATUS_COLOR.katilmiyor }} />
            <i style={{ width: `${pct(wait.length, all.length)}%`, background: STATUS_COLOR.bekliyor }} />
          </div>
          <div className="legend">
            <span><i style={{ background: STATUS_COLOR.katiliyor }} /> {labels.katiliyor}</span>
            <span><i style={{ background: STATUS_COLOR.katilmiyor }} /> {labels.katilmiyor}</span>
            <span><i style={{ background: STATUS_COLOR.bekliyor }} /> {labels.bekliyor}</span>
            <span style={{ marginLeft: "auto", fontWeight: 700, color: "var(--ink)" }}>{sinav ? "Başvuru" : "Cevap"} oranı %{sinav ? pct(yes.length, all.length) : respRate}</span>
          </div>
        </div>
      </div>

      <div className="grid grid-2" style={{ marginBottom: 18 }}>
        <div className="card" id="ekle" data-tour="add">
          <h2><span className="icon-tile"><Plus size={18} /></span> Davetli ekle</h2>
          <form action={addGuest.bind(null, e.id)} className="add-form">
            <div className="row">
              <label className="field" style={{ flex: 2 }}><span>{sinav ? "Ad Soyad (veli / öğrenci)" : "Ad Soyad / Aile"}</span><input type="text" name="name" required placeholder={sinav ? "Ahmet Yılmaz" : "Yılmaz Ailesi"} /></label>
              <label className="field" style={{ flex: 2 }}><span>Telefon</span><input type="tel" name="phone" placeholder="05xx xxx xx xx" /></label>
              {sinav ? (
                <label className="field" style={{ flex: 1.4 }}><span>Kategori</span>
                  <select name="category" defaultValue={kat && kat !== "yok" ? kat : ""}>
                    <option value="">Seçilmedi</option>
                    {cats.map((c, i) => <option key={c.id} value={c.id}>{i + 1} · {catColor(i).label}</option>)}
                  </select>
                </label>
              ) : (
                <label className="field" style={{ flex: 1 }}><span>Kişi</span><input type="number" name="max_people" min={1} max={20} defaultValue={2} /></label>
              )}
            </div>
            <button className="btn btn-primary"><Plus size={16} /> Ekle</button>
          </form>
          <details className="box" style={{ marginTop: 16 }}>
            <summary><ClipboardPaste size={16} /> Toplu ekle — Excel'den kopyala, yapıştır</summary>
            <form action={importGuests.bind(null, e.id)} style={{ marginTop: 10 }}>
              {sinav ? (
                <>
                  <textarea name="list" rows={6} placeholder={"Her satıra bir kişi:\nAhmet Yılmaz; 0532 111 22 33; 2\nZeynep Kaya, 05441112233, 4. Kategori\nElif Demir\t05051234567\tk1"} />
                  <p className="hint">Sırası: <b>Ad, telefon, kategori</b>. Kategori numara (<b>2</b>), “<b>2. Kategori</b>” ya da <b>k2</b> olabilir; telefon ve kategori isteğe bağlı.</p>
                  {cats.length > 0 && (
                    <div className="cat-legend">
                      {cats.map((c, i) => <span key={c.id}><CatChip x={x} id={c.id} /> <small className="muted">{c.who}</small></span>)}
                    </div>
                  )}
                </>
              ) : (
                <>
                  <textarea name="list" rows={6} placeholder={"Her satıra bir davetli:\nYılmaz Ailesi, 0532 111 22 33, 4\nAhmet Kaya, 05441112233, 2\nZeynep Demir"} />
                  <p className="hint">Sırası: <b>Ad, telefon, kişi sayısı</b>. Telefon ve kişi sayısı isteğe bağlı. Excel sütunlarını doğrudan yapıştırabilirsiniz.</p>
                </>
              )}
              <button className="btn">Listeyi ekle</button>
            </form>
          </details>
        </div>

        <div className="card" data-tour="share">
          <h2><span className="icon-tile green"><Share2 size={18} /></span> Paylaş</h2>
          <div style={{ display: "flex", gap: 14, alignItems: "flex-start" }}>
            {e.has_image ? (
              <img className="share-thumb" src={`/gorsel/${e.slug}`} alt="" style={{ width: 84, borderRadius: 12, border: "1px solid var(--line)", flex: "none" }} />
            ) : (
              <Link href={`/panel/${e.id}/tasarim`} className="icon-tile share-thumb" style={{ width: 84, height: 105, borderRadius: 12, flex: "none" }} aria-label="Tasarla"><ImageIcon size={26} /></Link>
            )}
            <div style={{ minWidth: 0, flex: 1 }}>
              <p className="small muted" style={{ marginTop: 0 }}>
                Genel link herkese aynı davetiyeyi gösterir
                {e.open_rsvp ? <>; <b>açık LCV</b> açık, listede olmayanlar da {sinav ? "başvurduğunu bildirebilir" : "katılım bildirebilir"}.</> : <>. Gruplarda paylaşmak için <Link href={`/panel/${e.id}/duzenle`}>açık LCV'yi</Link> açabilirsiniz.</>}
              </p>
              <div style={{ display: "flex", gap: 6 }}>
                <div className="input-icon" style={{ flex: 1, minWidth: 0 }}><Link2 size={16} /><input type="text" readOnly value={publicUrl} aria-label="Genel davetiye linki" /></div>
                <CopyButton text={publicUrl} label={<><Copy size={15} /> Kopyala</>} className="btn" />
              </div>
            </div>
          </div>
          <div style={{ display: "flex", gap: 8, marginTop: 14, flexWrap: "wrap" }}>
            <a className="btn btn-wa btn-sm" target="_blank" href={`https://wa.me/?text=${encodeURIComponent(`${eventNames(e)}\n${EVENT_TYPES[e.type]?.title} ${sinav ? "🏆" : "💌"}\n\n${publicUrl}`)}`}><MessageCircle size={15} /> WhatsApp grubuna paylaş</a>
            {e.has_image ? <a className="btn btn-sm" href={`/gorsel/${e.slug}`} download={`davetiye-${e.slug}.png`}><Download size={15} /> Görseli indir</a> : null}
            <Link className="btn btn-sm" href={`/panel/${e.id}/tasarim`}><Palette size={15} /> Tasarım</Link>
            {sinav && e.external_url && <a className="btn btn-sm" href={e.external_url} target="_blank" rel="noopener"><ExternalLink size={15} /> Resmî başvuru sayfası</a>}
          </div>
          {e.rsvp_deadline && <p className="small muted" style={{ marginBottom: 0 }}>Son cevap tarihi: <b>{formatDate(e.rsvp_deadline, false)}</b></p>}
        </div>
      </div>

      {all.length > 0 && !guide["ipucu:telefon"] && <Tip id="ipucu:telefon">{sinav ? "Başvurduğunu telefonla ya da gruptan mı bildirdi? Satırdaki durum kutusundan \"Başvurdu\"yu seçmen yeterli; kategori kutusundan kategorisini de düzeltebilirsin." : TIPS["ipucu:telefon"]}</Tip>}
      {yes.length + no.length > 0 && !guide["ipucu:excel"] && <Tip id="ipucu:excel">{sinav ? "\"Excel\" düğmesiyle listeyi kategorileriyle birlikte indirip ekibinle paylaşabilirsin." : TIPS["ipucu:excel"]}</Tip>}

      <div className="card" id="davetliler" data-tour="guests">
        <div className="card-head">
          <h2><span className="icon-tile blue"><Users size={18} /></span> Davetliler <span className="count-pill">{all.length}</span></h2>
          <form className="input-icon" style={{ marginLeft: "auto", width: 260, maxWidth: "100%" }} role="search">
            {filter !== "tumu" && <input type="hidden" name="s" value={filter} />}
            {kat && <input type="hidden" name="kat" value={kat} />}
            <Search size={16} />
            <input type="search" name="q" defaultValue={sp.q ?? ""} placeholder="İsim veya telefon ara" aria-label="Davetli ara" />
          </form>
        </div>

        <div className="filters">
          <div className="filter-row" aria-label="Duruma göre süz">
            <span className="filter-label">Durum</span>
            {statusChips.map(([k, l, color]) => (
              <Link key={k} href={href({ s: k === "tumu" ? undefined : k })} className={`fchip ${filter === k ? "on" : ""}`} aria-current={filter === k ? "true" : undefined}>
                {color && <i style={{ background: color }} />}{l} <span className="count">{filterGuests(d, { s: k, kat: sp.kat }).length}</span>
              </Link>
            ))}
          </div>
          {sinav && cats.length > 0 && (
            <div className="filter-row" aria-label="Kategoriye göre süz">
              <span className="filter-label">Kategori</span>
              <Link href={href({ kat: undefined })} className={`fchip ${!kat ? "on" : ""}`}>Tümü <span className="count">{all.length}</span></Link>
              {cats.map((c, i) => {
                const col = catColor(i);
                const on = kat === c.id;
                return (
                  <Link key={c.id} href={href({ kat: c.id })} className={`fchip cat ${on ? "on" : ""}`} title={`${c.title} · ${c.who}`}
                    style={on ? { background: col.bg, color: col.fg, borderColor: col.ring } : undefined}>
                    <b style={{ background: col.ring }}>{i + 1}</b>{col.label} <span className="count">{all.filter((g) => g.category === c.id).length}</span>
                  </Link>
                );
              })}
              {uncategorized > 0 && <Link href={href({ kat: "yok" })} className={`fchip ${kat === "yok" ? "on" : ""}`}>Kategorisiz <span className="count">{uncategorized}</span></Link>}
            </div>
          )}
          {(filter !== "tumu" || kat || q) && (
            <Link href={`/panel/${e.id}#davetliler`} className="clear-filters"><X size={13} /> Filtreleri temizle · {list.length} sonuç</Link>
          )}
        </div>

        {list.length > 0 && (() => {
          const qd = buildQueue(list, { categoryOrder: cats.map((c) => c.id) });
          const qs = new URLSearchParams(Object.entries({ s: filter === "tumu" ? "" : filter, kat, q: sp.q ?? "" }).filter(([, v]) => v)).toString();
          return (
            <div className="bulk-send">
              <span className="icon-tile green"><ListOrdered size={18} /></span>
              <div>
                <b>Bu listeye sırayla gönder</b>
                <small>{qd.items.length > 0
                  ? `${qd.items.length} numaraya davetiye hazır${qd.skipped.length ? ` · ${qd.skipped.length} kişi atlanacak (numarasız / zaten gönderildi)` : ""}`
                  : "Bu listedeki herkese zaten gönderildi ya da numarası yok."}</small>
              </div>
              <Link className={`btn ${qd.items.length ? "btn-wa" : "btn-ghost"}`} href={`/panel/${e.id}/gonder${qs ? "?" + qs : ""}`}>
                <Send size={16} /> {qd.items.length ? "Gönderime başla" : "Listeyi gör"}
              </Link>
            </div>
          );
        })()}

        {list.length === 0 ? (
          <div className="empty">{all.length === 0 ? "Henüz davetli eklenmedi. Yukarıdan tek tek ya da Excel'den toplu ekleyebilirsiniz." : "Bu filtrede davetli yok."}</div>
        ) : (
          <div className="table-wrap">
            <table className="list guests">
              <thead><tr><th>Davetli</th>{sinav && <th>Kategori</th>}<th>Durum</th><th>Takip</th><th style={{ textAlign: "right" }}>İşlemler</th></tr></thead>
              <tbody>
                {list.map((g) => {
                  const ci = catPos(x, g.category);
                  return (
                    <tr key={g.id}>
                      <td className="td-guest">
                        <div className="guest-cell">
                          <span className="avatar" style={sinav && ci >= 0 ? { background: catColor(ci).bg, color: catColor(ci).fg } : undefined}>{initials(g.name)}</span>
                          <div style={{ minWidth: 0 }}>
                            <b>{g.name}</b>
                            <div className="tiny muted" style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                              {g.phone && <span><Phone size={11} style={{ verticalAlign: -1 }} /> {formatPhone(g.phone)}</span>}
                              {!sinav && <span>{g.max_people} kişilik davet</span>}
                              {g.self_registered ? <span className="badge b-brand plain" style={{ padding: "0 7px" }}>Açık linkten</span> : null}
                            </div>
                            {g.note && <div className="small" style={{ marginTop: 4, color: "var(--ink-2)" }}><MessageCircle size={12} style={{ verticalAlign: -1 }} /> {g.note}</div>}
                          </div>
                        </div>
                      </td>
                      {sinav && (
                        <td data-label="Kategori">
                          <div className="stack">
                            <CatChip x={x} id={g.category} />
                            {cats.length > 0 && (
                              <form action={setGuestCategory.bind(null, e.id, g.id)}>
                                <AutoSelect name="category" value={ci >= 0 ? g.category ?? "" : ""} options={catOptions} label={`${g.name} kategorisi`} placeholder="Seçilmedi" />
                              </form>
                            )}
                          </div>
                        </td>
                      )}
                      <td data-label="Durum">
                        <div className="stack">
                          <StatusChip status={g.status} label={labels[g.status]} extra={!sinav && g.status === "katiliyor" ? ` · ${g.attending_count} kişi` : ""} />
                          <form action={setGuestStatus.bind(null, e.id, g.id)}>
                            <StatusSelect status={g.status} count={g.attending_count} max={g.max_people} labels={labels} showCount={!sinav} />
                          </form>
                        </div>
                      </td>
                      <td data-label="Takip">
                        <div className="track">
                          {g.sent_at ? <span><Send size={12} /> Gönderildi · {when(g.sent_at)}</span> : !g.self_registered && <span>Henüz gönderilmedi</span>}
                          {g.viewed_at && <span><Eye size={12} /> Açtı · {when(g.viewed_at)}</span>}
                          {g.responded_at && g.status !== "bekliyor" && <span style={{ color: "var(--green)" }}><Check size={12} /> {sinav ? "İşaretlendi" : "Cevapladı"} · {when(g.responded_at)}</span>}
                        </div>
                      </td>
                      <td className="td-actions">
                        <div className="cell-actions">
                          {g.phone && <a className="btn btn-sm btn-wa" target="_blank" href={`/panel/${e.id}/wa/${g.id}`} title="WhatsApp ile gönder"><MessageCircle size={14} /> {g.sent_at ? "Tekrar" : "Gönder"}</a>}
                          <CopyButton text={`${publicUrl}?k=${g.token}`} label={<><Link2 size={14} /> Link</>} />
                          <a className="btn btn-sm icon-btn" href={`${publicUrl}?k=${g.token}&onizleme=1`} target="_blank" title="Davetliye özel sayfayı gör" aria-label="Davetliye özel sayfayı gör"><ExternalLink size={14} /></a>
                          <form action={deleteGuest.bind(null, e.id, g.id)}>
                            <ConfirmSubmit className="btn btn-sm icon-btn btn-danger" message={`${g.name} listeden silinsin mi?`}><Trash2 size={14} /></ConfirmSubmit>
                          </form>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
