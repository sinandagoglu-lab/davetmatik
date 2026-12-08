import Link from "next/link";
import { ArrowLeft, Trash2 } from "lucide-react";
import TopBar from "@/components/TopBar";
import EventForm from "@/components/EventForm";
import { requireUser } from "@/lib/auth";
import { ownedEvent } from "@/lib/server";
import { updateEvent, deleteEvent } from "@/app/actions/events";
import { ConfirmSubmit } from "@/components/ClientBits";

export const metadata = { title: "Etkinliği düzenle" };

export default async function Duzenle({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const e = ownedEvent(user, id);
  return (
    <>
      <TopBar />
      <main className="container page" style={{ maxWidth: 820 }}>
        <Link href={`/panel/${e.id}`} className="crumb"><ArrowLeft size={14} /> Etkinliğe dön</Link>
        <div className="page-head"><h1>Etkinlik bilgileri</h1></div>
        <EventForm user={user} e={e} action={updateEvent.bind(null, e.id)} submit="Değişiklikleri kaydet" />
        <div className="card" style={{ marginTop: 16, borderColor: "#fbd0da" }}>
          <h2><span className="icon-tile red"><Trash2 size={18} /></span> Etkinliği sil</h2>
          <p className="small muted">Etkinlik, tasarım ve tüm davetli/LCV kayıtları kalıcı olarak silinir.</p>
          <form action={deleteEvent.bind(null, e.id)}><ConfirmSubmit className="btn btn-danger" message="Etkinlik ve tüm davetli kayıtları kalıcı olarak silinecek. Emin misiniz?">Etkinliği kalıcı olarak sil</ConfirmSubmit></form>
        </div>
      </main>
    </>
  );
}
