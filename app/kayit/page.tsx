import Link from "next/link";
import { redirect } from "next/navigation";
import { AlertCircle, Building2, UserRound } from "lucide-react";
import TopBar from "@/components/TopBar";
import AuthSide from "@/components/AuthSide";
import { register } from "@/app/actions/auth";
import { currentUser } from "@/lib/auth";

export const metadata = { title: "Kayıt ol" };

export default async function Kayit({ searchParams }: { searchParams: Promise<{ hata?: string; tip?: string }> }) {
  if (await currentUser()) redirect("/panel");
  const sp = await searchParams;
  const firma = sp.tip === "firma";
  return (
    <>
      <TopBar />
      <div className="auth-wrap">
        <AuthSide
          title={<>Davetiyeni hazırla,<br />gerisini bize bırak.</>}
          items={["Fotoğraflı davetiye düzenleyici", "Kişiye özel davetiye linkleri", "WhatsApp ile tek tık gönderim", "Canlı katılım (LCV) takibi"]}
        />
        <div className="auth-form">
          <div>
            <h1>Hesap oluştur</h1>
            <p className="muted" style={{ marginTop: 0 }}>Ücretsiz, kredi kartı gerekmez.</p>
            {sp.hata && <div className="alert alert-error"><AlertCircle size={18} />{sp.hata}</div>}
            <form action={register}>
              <div className="choice">
                <label><input type="radio" name="account_type" value="bireysel" defaultChecked={!firma} />
                  <span className="icon-tile"><UserRound size={18} /></span><span><b>Bireysel</b><small>Kendi etkinliğim</small></span></label>
                <label><input type="radio" name="account_type" value="firma" defaultChecked={firma} />
                  <span className="icon-tile"><Building2 size={18} /></span><span><b>Firma</b><small>Organizasyon / salon</small></span></label>
              </div>
              <label className="field"><span>Ad Soyad</span><input type="text" name="name" required autoComplete="name" /></label>
              <label className="field"><span>Firma adı <small>(firma hesabı için)</small></span><input type="text" name="company_name" autoComplete="organization" /></label>
              <label className="field"><span>E-posta</span><input type="email" name="email" required autoComplete="email" /></label>
              <div className="row">
                <label className="field"><span>Telefon <small>(isteğe bağlı)</small></span><input type="tel" name="phone" placeholder="05xx xxx xx xx" autoComplete="tel" /></label>
                <label className="field"><span>Şifre</span><input type="password" name="password" required minLength={8} placeholder="En az 8 karakter" autoComplete="new-password" /></label>
              </div>
              <label className="check"><input type="checkbox" name="kvkk" required /> <span><Link href="/kvkk" target="_blank">KVKK aydınlatma metnini</Link> okudum, kişisel verilerimin işlenmesini kabul ediyorum.</span></label>
              <button className="btn btn-grad btn-lg btn-block">Hesabımı oluştur</button>
            </form>
            <p className="small muted" style={{ textAlign: "center" }}>Zaten hesabın var mı? <Link href="/giris"><b>Giriş yap</b></Link></p>
          </div>
        </div>
      </div>
    </>
  );
}
