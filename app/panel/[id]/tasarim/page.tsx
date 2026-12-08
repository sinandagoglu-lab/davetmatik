import Link from "next/link";
import TopBar from "@/components/TopBar";
import { requireUser } from "@/lib/auth";
import { ownedEvent } from "@/lib/server";

export const metadata = { title: "Davetiye tasarımı" };

export default async function Tasarim({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const e = ownedEvent(user, id);
  return (
    <>
      <TopBar />
      <iframe className="editor-frame" src={`/editor.html?e=${e.id}`} title="Davetiye düzenleyici" />
      <noscript><Link href={`/panel/${e.id}`}>Panele dön</Link></noscript>
    </>
  );
}
