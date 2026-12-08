import Link from "next/link";
import { ArrowLeft, Info, ListOrdered, RotateCcw, UserX, Zap } from "lucide-react";
import TopBar from "@/components/TopBar";
import SendQueue, { type QueueView } from "@/components/panel/SendQueue";
import { requireUser } from "@/lib/auth";
import { baseUrl, ownedEvent } from "@/lib/server";
import { guests } from "@/lib/repo/guests";
import { remindersFor } from "@/lib/reminders";
import { buildQueue, composeMessage, SKIP_LABEL } from "@/lib/sendQueue";
import { eventNames, formatPhone } from "@/lib/util";
import { catColor } from "@/lib/catColors";
import { isConfigured as waApiConfigured } from "@/lib/whatsappApi";
import { filterGuests, panelData } from "@/components/panel/shared";

export const metadata = { title: "Sırayla gönder" };

type SP = { s?: string; kat?: string; q?: string; h?: string; yeniden?: string };

const FILTER_NAME: Record<string, string> = {
  tumu: "Tüm davetliler", gonderilmedi: "Henüz gönderilmeyenler", katiliyor: "", bekliyor: "", katilmiyor: "",
};

export default async function SequentialSend({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<SP> }) {
  const user = await requireUser();
  const { id } = await params;
  const sp = await searchParams;
  const e = ownedEvent(user, id);
  const base = await baseUrl();
  const d = panelData(e, guests.list(e.id), `${base}/d/${e.slug}`);
  const cats = d.x?.categories ?? [];
  const reminder = sp.h ? remindersFor(e, new Date()).find((r) => r.id === sp.h) : undefined;
  const list = reminder ? d.all : filterGuests(d, sp);
  const resend = sp.yeniden === "1";
  const q = buildQueue(list, { reminder, resend, categoryOrder: cats.map((c) => c.id) });

  const linkFor = (g: { token: string }) => `${base}/d/${e.slug}?k=${g.token}`;
  const items: QueueView[] = q.items.map((it) => {
    const [first, ...rest] = it.guests;
    const qs = new URLSearchParams();
    if (reminder) qs.set("h", reminder.id);
    if (rest.length) qs.set("ek", rest.map((g) => g.id).join(","));
    return {
      key: it.phone,
      ids: it.guests.map((g) => g.id),
      href: `/panel/${e.id}/wa/${first.id}${qs.size ? "?" + qs : ""}`,
      phone: formatPhone(it.phone),
      reason: it.reason,
      people: it.guests.map((g) => {
        const i = cats.findIndex((c) => c.id === g.category);
        return { name: g.name, cat: i >= 0 ? { n: i + 1, label: catColor(i).label, fg: catColor(i).fg, bg: catColor(i).bg, ring: catColor(i).ring } : null };
      }),
      text: composeMessage(e, it.guests, linkFor, reminder),
    };
  });

  const statusLabel = sp.s && sp.s in d.labels ? d.labels[sp.s as keyof typeof d.labels] : FILTER_NAME[sp.s ?? "tumu"] || "Tüm davetliler";
  const catName = sp.kat === "yok" ? "Kategorisiz" : cats.find((c) => c.id === sp.kat)?.title;
  const listName = reminder ? `Hatırlatma: ${reminder.title}` : [statusLabel, catName, sp.q && `“${sp.q}” araması`].filter(Boolean).join(" · ");
  const back = reminder ? `/panel/${e.id}?sekme=hatirlatmalar#h-${reminder.id}` : `/panel/${e.id}${sp.s || sp.kat || sp.q ? "?" + new URLSearchParams(Object.entries({ s: sp.s ?? "", kat: sp.kat ?? "", q: sp.q ?? "" }).filter(([, v]) => v)) : ""}#davetliler`;
  const toggleResend = (() => {
    const p = new URLSearchParams(Object.entries(sp).filter(([k, v]) => k !== "yeniden" && v) as [string, string][]);
    if (!resend) p.set("yeniden", "1");
    return `/panel/${e.id}/gonder${p.size ? "?" + p : ""}`;
  })();
  const api = waApiConfigured();
  const storeKey = `dm-sira-${e.id}-${reminder?.id ?? "davet"}-${sp.s ?? ""}-${sp.kat ?? ""}-${sp.q ?? ""}-${resend ? 1 : 0}`;

  return (
    <>
      <TopBar />
      <main className="container page" style={{ maxWidth: 860 }}>
        <Link href={back} className="crumb"><ArrowLeft size={14} /> {eventNames(e)}</Link>
        <div className="page-head">
          <div>
            <div className="eyebrow"><ListOrdered size={13} /> Sırayla gönder</div>
            <h1>{reminder ? reminder.title : "Davetiyeyi gönder"}</h1>
            <p className="muted" style={{ margin: "4px 0 0" }}>Liste: <b>{listName}</b> · {items.length} numara{q.skipped.length ? ` · ${q.skipped.length} kişi atlandı` : ""}</p>
          </div>
        </div>

        <div className="seq-how">
          <Info size={16} aria-hidden="true" />
          <span>Sıra otomatik hazırlandı: önce hiç mesaj almamışlar, sonra davetiyeyi açmamışlar, sonra cevap vermemişler; aynı numaradaki kişiler tek mesajda birleşti.
            {api
              ? <> <b>Otomatik</b> modda mesajlar WhatsApp Business API ile sırayla kendiliğinden gider; <b>Elle</b> modda her numara için <b>WhatsApp&apos;ta gönder</b>&apos;e basarsınız.</>
              : <> Siz yalnızca <b>WhatsApp&apos;ta gönder</b>&apos;e basın; WhatsApp&apos;ta “Gönder”e dokunup geri dönünce sıradaki kişi açılır.</>}</span>
        </div>

        <SendQueue eventId={e.id} items={items} storeKey={storeKey} backHref={back} api={api} />

        <div className="seq-foot">
          <Link className="btn btn-sm" href={toggleResend}><RotateCcw size={14} /> {resend ? "Daha önce gönderilenleri çıkar" : "Daha önce gönderilenleri de ekle"}</Link>
          {!api && (
            <details className="seq-api-note">
              <summary><Zap size={15} /> Tam otomatik gönderim: kurulmadı</summary>
              <p>Tek tuşla, sizin dokunmanıza gerek kalmadan gönderim için resmî <b>WhatsApp Business API</b> gerekir
                (Meta, konuşma başına ücretlendirir; onaylı bir mesaj şablonu ister). Sunucuda <code>WHATSAPP_TOKEN</code>,{" "}
                <code>WHATSAPP_PHONE_NUMBER_ID</code> ve <code>WHATSAPP_TEMPLATE</code> ayarlanınca burada “Otomatik gönder” seçeneği açılır.
                Ayrıntılar README dosyasında.</p>
            </details>
          )}
          {q.skipped.length > 0 && (
            <details className="seq-skipped">
              <summary><UserX size={15} /> Atlananlar ({q.skipped.length})</summary>
              <ul>
                {q.skipped.map((s) => <li key={s.guest.id}><b>{s.guest.name}</b> <span className="muted">— {SKIP_LABEL[s.reason]}</span></li>)}
              </ul>
            </details>
          )}
        </div>
      </main>
    </>
  );
}
