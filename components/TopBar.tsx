import Link from "next/link";
import { LogOut } from "lucide-react";
import { currentUser } from "@/lib/auth";
import { logout } from "@/app/actions/auth";
import Logo from "./Logo";
import { HelpMenu } from "./Guide";

function initials(s: string) {
  return s.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]?.toLocaleUpperCase("tr-TR")).join("");
}

export default async function TopBar() {
  const user = await currentUser();
  return (
    <header className="topbar">
      <div className="container">
        <Logo href={user ? "/panel" : "/"} />
        <nav>
          {user ? (
            <>
              <HelpMenu />
              <Link href="/panel" className="navlink">{user.account_type === "firma" ? "Müşteri etkinlikleri" : "Etkinliklerim"}</Link>
              <span className="user-pill" title={user.email}>
                <span className="avatar">{initials(user.account_type === "firma" ? user.company_name || user.name : user.name)}</span>
                {user.account_type === "firma" ? user.company_name || user.name : user.name.split(" ")[0]}
              </span>
              <form action={logout}><button className="btn btn-ghost btn-sm icon-btn" title="Çıkış yap" aria-label="Çıkış yap"><LogOut size={16} /></button></form>
            </>
          ) : (
            <>
              <Link href="/#nasil" className="navlink">Nasıl çalışır?</Link>
              <Link href="/#firmalar" className="navlink">Firmalar için</Link>
              <Link href="/kilavuz" className="navlink">Kılavuz</Link>
              <Link href="/giris" className="navlink">Giriş yap</Link>
              <Link href="/kayit" className="btn btn-primary btn-sm">Ücretsiz başla</Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
