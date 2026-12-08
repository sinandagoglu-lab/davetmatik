import Link from "next/link";
import { redirect } from "next/navigation";
import { AlertCircle } from "lucide-react";
import TopBar from "@/components/TopBar";
import AuthSide from "@/components/AuthSide";
import { login } from "@/app/actions/auth";
import { currentUser } from "@/lib/auth";

export const metadata = { title: "Giriş yap" };

export default async function Giris({ searchParams }: { searchParams: Promise<{ hata?: string }> }) {
  if (await currentUser()) redirect("/panel");
  const sp = await searchParams;
  return (
    <>
      <TopBar />
      <div className="auth-wrap">
        <AuthSide
          title={<>Tekrar hoş geldin 👋</>}
          items={["Cevaplar seni bekliyor", "Hatırlatma göndermeyi unutma", "Davetiyeni istediğin an güncelle"]}
        />
        <div className="auth-form">
          <div>
            <h1>Giriş yap</h1>
            <p className="muted" style={{ marginTop: 0 }}>Etkinliklerine ve davetli listene ulaş.</p>
            {sp.hata && <div className="alert alert-error"><AlertCircle size={18} />{sp.hata}</div>}
            <form action={login}>
              <label className="field"><span>E-posta</span><input type="email" name="email" required autoComplete="email" /></label>
              <label className="field"><span>Şifre</span><input type="password" name="password" required autoComplete="current-password" /></label>
              <button className="btn btn-grad btn-lg btn-block">Giriş yap</button>
            </form>
            <p className="small muted" style={{ textAlign: "center" }}>Hesabın yok mu? <Link href="/kayit"><b>Ücretsiz kayıt ol</b></Link></p>
          </div>
        </div>
      </div>
    </>
  );
}
