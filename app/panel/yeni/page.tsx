import Link from "next/link";
import { AlertCircle, ArrowLeft, ArrowRight, PartyPopper } from "lucide-react";
import TopBar from "@/components/TopBar";
import EventForm from "@/components/EventForm";
import { Tour } from "@/components/Guide";
import { users } from "@/lib/repo/users";
import { TOURS } from "@/lib/guide";
import { requireUser } from "@/lib/auth";
import { createEvent } from "@/app/actions/events";

export const metadata = { title: "Yeni etkinlik" };

export default async function Yeni({ searchParams }: { searchParams: Promise<{ hata?: string; ilk?: string }> }) {
  const user = await requireUser();
  const sp = await searchParams;
  return (
    <>
      <TopBar />
      <main className="container page" style={{ maxWidth: 820 }}>
        <Link href="/panel" className="crumb"><ArrowLeft size={14} /> Etkinliklerim</Link>
        <div className="page-head"><div><div className="eyebrow">Adım 1 / 4</div><h1>Yeni etkinlik oluştur</h1></div></div>
        {sp.ilk && <div className="alert alert-brand"><PartyPopper size={18} /><span>Hesabın hazır! Şimdi ilk etkinliğinin bilgilerini gir; sonraki adımda davetiyeni tasarlayacaksın.</span></div>}
        {sp.hata && <div className="alert alert-error"><AlertCircle size={18} />{sp.hata}</div>}
        <Tour id="tur:yeni" steps={TOURS["tur:yeni"]} autoStart={!users.guide(user)["tur:yeni"]} />
        <EventForm user={user} action={createEvent} submit={<>Kaydet ve davetiyeyi tasarla <ArrowRight size={18} /></>} />
      </main>
    </>
  );
}
