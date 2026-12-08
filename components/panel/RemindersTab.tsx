import Link from "next/link";
import { BellRing, ListOrdered, CheckCircle2, Copy, Info, MessageCircle, PhoneOff, Repeat } from "lucide-react";
import { CopyButton } from "@/components/ClientBits";
import { formatDate } from "@/lib/util";
import { matches, nextReminder, sentFor, stateLabel, type Reminder } from "@/lib/reminders";
import { CatChip, StatusChip } from "./CatChip";
import { STATUS_COLOR, type PanelData } from "./shared";
import PosterShare from "./PosterShare";

const MONTHS = ["Oca", "Şub", "Mar", "Nis", "May", "Haz", "Tem", "Ağu", "Eyl", "Eki", "Kas", "Ara"];

function DateTile({ r }: { r: Reminder }) {
  if (r.timing.kind !== "date") return <div className="rem-date flow" aria-hidden><Repeat size={22} /></div>;
  const [, m, d] = r.timing.date.split("-").map(Number);
  return (
    <div className="rem-date" aria-hidden>
      <b>{d}</b><span>{MONTHS[m - 1]}</span>{r.timing.time && <small>{r.timing.time}</small>}
    </div>
  );
}

export default function RemindersTab({ d, reminders }: { d: PanelData; reminders: Reminder[] }) {
  const { e, all, sinav, x, labels, publicUrl } = d;
  const next = nextReminder(reminders);

  return (
    <>
      <div className="rem-intro">
        <span className="icon-tile"><BellRing size={20} /></span>
        <div>
          <b>Doğru mesaj, doğru zamanda</b>
          <p>
            {sinav ? "Başvuru tarihlerine göre hazırlanmış hatırlatmalar. " : "Etkinlik tarihine göre hazırlanmış hatırlatmalar. "}
            Her kart kime ve ne zaman gönderileceğini gösterir; kişiye özel WhatsApp düğmesine basın ya da mesajı kopyalayıp gruba yapıştırın.
          </p>
          <p className="rem-note"><Info size={13} /> Mesajlar otomatik gönderilmez: WhatsApp'ı sizin telefonunuzda hazır metinle açarız, “Gönder”e siz basarsınız.</p>
        </div>
        {next && (
          <a href={`#h-${next.id}`} className="rem-next">
            <span className="tiny">Sıradaki</span>
            <b>{next.title}</b>
            <span className={`rem-ribbon ${next.state}`}>{stateLabel(next)}</span>
          </a>
        )}
      </div>

      {sinav && <PosterShare d={d} />}

      {reminders.length === 0 ? (
        <div className="card empty">Hatırlatma oluşturmak için etkinliğe tarih ekleyin. <Link href={`/panel/${e.id}/duzenle`}>Bilgileri düzenle</Link></div>
      ) : (
        <ol className="rem-timeline">
          {reminders.map((r) => {
            const targets = all.filter((g) => matches(r, g));
            const withPhone = targets.filter((g) => g.phone);
            const done = withPhone.filter((g) => sentFor(r, g)).length;
            const isNext = next?.id === r.id;
            const sample = targets[0]?.name ?? (sinav ? "Ahmet Yılmaz" : "Yılmaz Ailesi");
            return (
              <li key={r.id} id={`h-${r.id}`} className={`rem ${r.state} ${isNext ? "next" : ""}`}>
                <DateTile r={r} />
                <article className="rem-card">
                  <header className="rem-head">
                    <div style={{ minWidth: 0 }}>
                      <div className="rem-when">
                        <span className={`rem-ribbon ${r.state}`}>{r.timing.kind === "after-answer" ? "Başvurdukça" : stateLabel(r)}</span>
                        {r.timing.kind === "date" && <span className="muted small">{formatDate(r.timing.date)}{r.timing.time ? ` · ${r.timing.time}` : ""}</span>}
                      </div>
                      <h3>{r.title}</h3>
                      <p className="small muted">{r.why}</p>
                    </div>
                  </header>
                  <div className="rem-audience">
                    {r.audience.statuses.map((s) => <StatusChip key={s} status={s} label={labels[s]} />)}
                    {r.audience.category && <CatChip x={x} id={r.audience.category} />}
                    {r.perCategory && sinav && <span className="small muted">Her kişiye kendi kategorisinin kitabı gider</span>}
                    <span className="rem-count"><b>{targets.length}</b> kişi{withPhone.length ? <> · <b>{done}</b>/{withPhone.length} gönderildi</> : null}</span>
                  </div>

                  <details className="rem-msg" open={isNext || r.state === "bugun"}>
                    <summary>Mesaj metni</summary>
                    <div className="rem-body">
                      <div className="wa-bubble" aria-label="Mesaj önizlemesi">{r.message(sample, `${publicUrl}?k=…`, targets[0])}</div>
                      <div className="rem-actions">
                        {r.perCategory && x?.categories.length ? (
                          <>
                            <span className="tiny muted">Gruba yapıştırmak için kategoriye göre kopyalayın:</span>
                            {x.categories.map((c) => (
                              <CopyButton key={c.id} text={r.message("", publicUrl, { name: "", status: "katiliyor", category: c.id })} className="btn btn-sm"
                                label={<><Copy size={14} /> <CatChip x={x} id={c.id} compact /> {c.title}</>} />
                            ))}
                          </>
                        ) : (
                          <>
                            <CopyButton text={r.message("", publicUrl)} className="btn btn-sm" label={<><Copy size={14} /> Mesajı kopyala</>} />
                            <span className="tiny muted">Grup için: kişisel hitap yerine “Merhaba,” ve genel link kullanılır.</span>
                          </>
                        )}
                      </div>
                    </div>
                  </details>

                  {withPhone.length - done > 0 && (
                    <Link className={`btn rem-seq ${isNext || r.state === "bugun" ? "btn-wa" : ""}`} href={`/panel/${e.id}/gonder?h=${r.id}`}>
                      <ListOrdered size={16} /> Sırayla gönder · {withPhone.length - done} kişi
                    </Link>
                  )}
                  {targets.length > 0 ? (
                    <details className={`rem-people ${withPhone.length - done === 0 ? "alldone" : ""}`} open={isNext && r.state === "bugun"}>
                      <summary>
                        <MessageCircle size={15} /> Kişiye özel gönder
                        <span className="count">{withPhone.length - done ? `${withPhone.length - done} bekliyor` : "hepsi gönderildi"}</span>
                      </summary>
                      <ul>
                        {targets.map((g) => {
                          const sent = sentFor(r, g);
                          return (
                            <li key={g.id} className={sent ? "sent" : ""}>
                              <span className="dot" style={{ background: STATUS_COLOR[g.status] }} aria-hidden />
                              <span className="nm">{g.name}</span>
                              {sinav && (r.perCategory || r.audience.category === undefined) && <CatChip x={x} id={g.category} compact />}
                              {sent && <span className="tiny ok"><CheckCircle2 size={13} /> Gönderildi</span>}
                              {g.phone ? (
                                <a className={`btn btn-sm ${sent ? "" : "btn-wa"}`} target="_blank" href={`/panel/${e.id}/wa/${g.id}?h=${r.id}`}>
                                  <MessageCircle size={14} /> {sent ? "Tekrar" : "WhatsApp"}
                                </a>
                              ) : <span className="tiny muted nophone"><PhoneOff size={13} /> Telefon yok</span>}
                            </li>
                          );
                        })}
                      </ul>
                    </details>
                  ) : (
                    <p className="rem-empty">Şu an bu hatırlatmanın gideceği kimse yok.</p>
                  )}
                </article>
              </li>
            );
          })}
        </ol>
      )}
    </>
  );
}
