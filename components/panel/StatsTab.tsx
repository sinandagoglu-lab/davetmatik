import { BarChart3, Eye, Filter, Layers, MailCheck, PieChart, Send, Users } from "lucide-react";
import { catColor } from "@/lib/catColors";
import { CatChip } from "./CatChip";
import { STATUS_COLOR, pct, type PanelData } from "./shared";

const STATUSES = ["katiliyor", "bekliyor", "katilmiyor"] as const;

export default function StatsTab({ d }: { d: PanelData }) {
  const { all, sinav, x, labels, yes, no, wait } = d;
  const total = all.length;
  const sent = all.filter((g) => g.sent_at).length;
  const viewed = all.filter((g) => g.viewed_at).length;
  const answered = sinav ? yes.length : yes.length + no.length;
  const funnel = [
    { label: "Davetli", n: total, Icon: Users, color: "#6366f1" },
    { label: "WhatsApp'tan gönderildi", n: sent, Icon: Send, color: "#8b5cf6" },
    { label: "Davetiyeyi açtı", n: viewed, Icon: Eye, color: "#c026d3" },
    { label: sinav ? labels.katiliyor : "Cevap verdi", n: answered, Icon: MailCheck, color: "var(--green)" },
  ];
  const cats = x?.categories ?? [];
  const catRows = cats.map((c, i) => {
    const gs = all.filter((g) => g.category === c.id);
    return { id: c.id, i, title: c.title, who: c.who, gs };
  });
  const none = all.filter((g) => !cats.some((c) => c.id === g.category));
  const count = (gs: typeof all, s: string) => gs.filter((g) => g.status === s).length;
  const people = yes.reduce((a, g) => a + g.attending_count, 0);

  if (!total) return <div className="card empty">İstatistikler davetli ekledikten sonra burada görünür.</div>;

  return (
    <div className="stats-grid">
      <section className="card" aria-labelledby="st-funnel">
        <h2 id="st-funnel"><span className="icon-tile"><Filter size={18} /></span> Davetten {sinav ? "başvuruya" : "cevaba"}</h2>
        <ol className="funnel">
          {funnel.map((f, i) => (
            <li key={f.label}>
              <div className="funnel-top">
                <span className="funnel-label"><f.Icon size={15} style={{ color: f.color }} /> {f.label}</span>
                <span className="funnel-n"><b>{f.n}</b> <span className="muted">%{pct(f.n, total)}</span></span>
              </div>
              <div className="bar"><i style={{ width: `${pct(f.n, total)}%`, background: f.color }} /></div>
              {i > 0 && funnel[i - 1].n > 0 && <div className="tiny muted funnel-step">Önceki adımın %{pct(f.n, funnel[i - 1].n)}’i</div>}
            </li>
          ))}
        </ol>
      </section>

      <section className="card" aria-labelledby="st-status">
        <h2 id="st-status"><span className="icon-tile green"><PieChart size={18} /></span> Durum dağılımı</h2>
        <div className="progress big" role="img" aria-label={STATUSES.map((s) => `${labels[s]} ${count(all, s)}`).join(", ")}>
          {STATUSES.map((s) => <i key={s} style={{ width: `${pct(count(all, s), total)}%`, background: STATUS_COLOR[s] }} />)}
        </div>
        <ul className="status-list">
          {STATUSES.map((s) => (
            <li key={s}>
              <i style={{ background: STATUS_COLOR[s] }} />
              <span>{labels[s]}</span>
              <b>{count(all, s)}</b>
              <span className="muted">%{pct(count(all, s), total)}</span>
            </li>
          ))}
        </ul>
        {!sinav && (
          <div className="kpis">
            <div><b>{people}</b><span>kişi geliyor</span></div>
            <div><b>{all.reduce((a, g) => a + g.max_people, 0)}</b><span>en fazla davetli kişi</span></div>
            <div><b>{all.filter((g) => g.self_registered).length}</b><span>açık linkten katılım</span></div>
          </div>
        )}
        {sinav && (
          <div className="kpis">
            <div><b>%{pct(yes.length, total)}</b><span>başvuru oranı</span></div>
            <div><b>{wait.length}</b><span>hatırlatılacak</span></div>
            <div><b>{all.filter((g) => g.self_registered).length}</b><span>açık linkten</span></div>
          </div>
        )}
      </section>

      {sinav && (
        <section className="card wide" aria-labelledby="st-cat">
          <h2 id="st-cat"><span className="icon-tile blue"><Layers size={18} /></span> Kategorilere göre</h2>
          {cats.length === 0 ? <p className="muted small">Bu etkinlikte kategori tanımlı değil.</p> : (
            <div className="table-wrap">
              <table className="list cat-table">
                <thead><tr><th>Kategori</th><th className="num">Toplam</th><th className="num">{labels.katiliyor}</th><th className="num">{labels.bekliyor}</th><th className="num">{labels.katilmiyor}</th><th style={{ width: "34%" }}>Başvuru</th></tr></thead>
                <tbody>
                  {[...catRows, ...(none.length ? [{ id: "", i: -1, title: "Kategorisiz", who: "Kategori seçilmemiş", gs: none }] : [])].map((r) => {
                    const t = r.gs.length;
                    const col = r.i >= 0 ? catColor(r.i) : null;
                    return (
                      <tr key={r.id || "none"}>
                        <td><div className="stack-row">{r.i >= 0 ? <CatChip x={x} id={r.id} /> : <span className="cat-chip none">Kategorisiz</span>}<span className="tiny muted">{r.who}</span></div></td>
                        <td className="num" data-label="Toplam"><b>{t}</b></td>
                        <td className="num" data-label={labels.katiliyor} style={{ color: "var(--green)" }}>{count(r.gs, "katiliyor")}</td>
                        <td className="num" data-label={labels.bekliyor} style={{ color: "var(--amber)" }}>{count(r.gs, "bekliyor")}</td>
                        <td className="num" data-label={labels.katilmiyor} style={{ color: "var(--red)" }}>{count(r.gs, "katilmiyor")}</td>
                        <td>
                          <div className="cat-bar" title={`%${pct(count(r.gs, "katiliyor"), t)} başvurdu`}>
                            <i style={{ width: `${pct(count(r.gs, "katiliyor"), t)}%`, background: col?.ring ?? "#a3a0b3" }} />
                          </div>
                          <span className="tiny muted">%{pct(count(r.gs, "katiliyor"), t)} başvurdu</span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {(
        <section className="card wide" aria-labelledby="st-tip">
          <h2 id="st-tip"><span className="icon-tile amber"><BarChart3 size={18} /></span> İpucu</h2>
          <p className="small muted" style={{ margin: 0 }}>
            Davetiyeyi açtığı hâlde {sinav ? "henüz başvurmayan" : "cevap vermeyen"} <b>{all.filter((g) => g.viewed_at && g.status === "bekliyor").length}</b> kişi var.
            {sinav ? " Hatırlatmalar sekmesindeki son başvuru kartlarıyla zamanında hatırlatın." : " Hatırlatmalar sekmesindeki “Cevap vermeyenlere hatırlatma” kartıyla kibarca hatırlatabilirsiniz."}
          </p>
        </section>
      )}
    </div>
  );
}
