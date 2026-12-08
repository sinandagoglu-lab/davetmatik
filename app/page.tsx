import Link from "next/link";
import {
  ArrowRight, BarChart3, Building2, Check, CheckCircle2, Clock, Image as ImageIcon,
  MapPin, MessageCircle, Send, ShieldCheck, Sparkles, UserRound, Users, Wand2,
} from "lucide-react";
import TopBar from "@/components/TopBar";
import Logo from "@/components/Logo";

const FEATURES = [
  [Wand2, "Fotoğrafınla tasarla", "Kendi fotoğrafını yükle, isimleri yaz. Yazıları parmağınla istediğin yere kaydır.", ""],
  [ImageIcon, "Her yere uygun boyut", "Instagram hikâye ve gönderi, WhatsApp, baskı (A5) ve e-posta boyutları tek tıkla.", "blue"],
  [Sparkles, "Kişiye özel davetiye", "Her davetliye kendi adıyla açılan özel link: \"Sayın Yılmaz Ailesi\".", "amber"],
  [MessageCircle, "WhatsApp'tan gönder", "Davetli listeni yapıştır, her kişiye hazır mesajla tek dokunuşta gönder.", "green"],
  [BarChart3, "Canlı LCV takibi", "Kim geliyor, kim gelmiyor, kaç kişi? Açtı mı, cevapladı mı? Hepsi anında panelde.", ""],
  [MapPin, "Konum, takvim, geri sayım", "Misafirler yol tarifi alır, etkinliği takvimine ekler, kaç gün kaldığını görür.", "red"],
] as const;

const HOW = [
  ["Etkinliğini oluştur", "Düğün, nişan, kına, sünnet, mevlit, kurumsal… Bilgileri bir kez gir."],
  ["Davetiyeni tasarla", "Şablon seç, fotoğrafını ekle, yazıları yerleştir. 5 dakika yeter."],
  ["Davetlilerini ekle", "Tek tek ya da Excel'den kopyala-yapıştır ile toplu olarak."],
  ["Gönder ve takip et", "WhatsApp'tan gönder; cevaplar canlı olarak paneline düşsün."],
];

export default function Home() {
  return (
    <>
      <TopBar />
      <main>
        <section className="hero">
          <div className="hero-bg">
            <i style={{ width: 520, height: 520, background: "#c4b5fd", top: -180, right: -80 }} />
            <i style={{ width: 420, height: 420, background: "#fbcfe8", top: 120, right: 260 }} />
            <i style={{ width: 360, height: 360, background: "#ddd6fe", bottom: -200, left: -120 }} />
          </div>
          <div className="container hero-grid">
            <div>
              <span className="pill"><b>Yeni</b> Fotoğraflı davetiye düzenleyici</span>
              <h1>Davetiyeni dakikalar içinde hazırla, <span className="grad-text">kimin geleceğini</span> anında gör.</h1>
              <p className="lead">Düğün, nişan, kına, sünnet ve kurumsal etkinlikler için dijital davetiye, WhatsApp ile gönderim ve canlı katılım (LCV) takibi. Hepsi tek yerde.</p>
              <div className="hero-cta">
                <Link href="/kayit" className="btn btn-grad btn-lg">Ücretsiz davetiye oluştur <ArrowRight size={18} /></Link>
                <Link href="/kayit?tip=firma" className="btn btn-lg"><Building2 size={18} /> Organizasyon firmasıyım</Link>
              </div>
              <div className="trust">
                <span><CheckCircle2 size={16} /> Kredi kartı gerekmez</span>
                <span><CheckCircle2 size={16} /> Uygulama indirmek yok</span>
                <span><CheckCircle2 size={16} /> KVKK uyumlu</span>
              </div>
            </div>
            <div className="hero-visual" aria-hidden>
              <div className="phone phone-1">
                <div className="screen">
                  <img src="/img/ornek-davetiye.webp" alt="" />
                  <div className="mini-rsvp">
                    <div className="who serif">Sayın Yılmaz Ailesi</div>
                    <div className="opts"><div className="on">✓ Katılıyorum</div><div>Katılamıyorum</div></div>
                  </div>
                </div>
              </div>
              <div className="float-card fc-1"><span className="icon-tile green"><Users size={18} /></span><div><b>128 kişi geliyor</b><span className="muted">%86 cevap oranı</span></div></div>
              <div className="float-card fc-2"><span className="icon-tile grad"><Send size={18} /></span><div><b>WhatsApp ile gönderildi</b><span className="muted">Yılmaz Ailesi · 4 kişi</span></div></div>
              <div className="float-card fc-3"><span className="icon-tile amber"><Clock size={18} /></span><div><b>186 gün kaldı</b><span className="muted">12 Haziran 2027</span></div></div>
            </div>
          </div>
        </section>

        <section className="section container">
          <div className="section-head">
            <div className="eyebrow">Özellikler</div>
            <h2>Kâğıt davetiyenin zahmeti yok, takibi kolay</h2>
            <p>Tasarımdan gönderime, gönderimden katılım takibine kadar her şey tek ekranda.</p>
          </div>
          <div className="grid grid-3">
            {FEATURES.map(([Ic, h, p, c]) => (
              <div key={h} className="card feature">
                <span className={`icon-tile ${c}`}><Ic size={20} /></span>
                <h3>{h}</h3><p>{p}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="section container" id="nasil">
          <div className="section-head">
            <div className="eyebrow">Nasıl çalışır?</div>
            <h2>4 adımda davetiye hazır</h2>
          </div>
          <div className="grid grid-4 how">
            {HOW.map(([h, p]) => <div key={h} className="card"><h3>{h}</h3><p>{p}</p></div>)}
          </div>
        </section>

        <section className="section container" id="firmalar">
          <div className="section-head">
            <div className="eyebrow">Kimler için?</div>
            <h2>Kendi kutlaman da, yüzlerce müşterin de</h2>
          </div>
          <div className="grid grid-2">
            <div className="card audience">
              <span className="icon-tile"><UserRound size={20} /></span>
              <h3>Bireysel</h3>
              <span className="muted">Kendi düğün, nişan veya kutlaman için</span>
              <ul>
                <li><Check size={18} /> Hazır şablonlar ve kendi fotoğrafın</li>
                <li><Check size={18} /> Kişiye özel davetiye linkleri</li>
                <li><Check size={18} /> WhatsApp gönderimi ve LCV takibi</li>
                <li><Check size={18} /> Takvim, konum ve geri sayım</li>
              </ul>
              <div style={{ marginTop: "auto" }}><Link href="/kayit" className="btn btn-primary">Bireysel başla <ArrowRight size={16} /></Link></div>
            </div>
            <div className="card audience dark">
              <span className="icon-tile grad"><Building2 size={20} /></span>
              <h3>Organizasyon firması</h3>
              <span className="muted">Organizasyon şirketleri, düğün salonları, ajanslar</span>
              <ul>
                <li><Check size={18} /> Sınırsız müşteri etkinliği tek panelde</li>
                <li><Check size={18} /> Müşteri bilgisi, arama ve filtreleme</li>
                <li><Check size={18} /> Açık LCV linki ve son cevap tarihi</li>
                <li><Check size={18} /> Katılım raporu ve Excel dışa aktarım</li>
              </ul>
              <div style={{ marginTop: "auto" }}><Link href="/kayit?tip=firma" className="btn btn-grad">Firma hesabı aç <ArrowRight size={16} /></Link></div>
            </div>
          </div>
        </section>

        <section className="container">
          <div className="cta-band">
            <h2>İlk davetiyen 5 dakika uzakta</h2>
            <p>Ücretsiz hesap aç, şablonunu seç, davetlilerine gönder.</p>
            <Link href="/kayit" className="btn btn-lg">Hemen başla <ArrowRight size={18} /></Link>
          </div>
          <footer className="footer">
            <Logo />
            <span style={{ display: "flex", gap: 18, alignItems: "center" }}>
              <Link href="/kvkk"><ShieldCheck size={14} style={{ verticalAlign: -2 }} /> KVKK</Link>
              <span>© {new Date().getFullYear()} Davetmatik</span>
            </span>
          </footer>
        </section>
      </main>
    </>
  );
}
