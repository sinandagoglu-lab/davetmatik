import Link from "next/link";
import {
  BarChart3, BookOpen, Building2, CircleHelp, GraduationCap, MessageCircle, Palette, PartyPopper, Rocket, Users,
} from "lucide-react";
import TopBar from "@/components/TopBar";

export const metadata = { title: "Kullanım kılavuzu" };

const SECTIONS = [
  { id: "baslarken", icon: Rocket, color: "", title: "Başlarken", body: (
    <>
      <p>Davetmatik ile bir davetiyeyi baştan sona 4 adımda hazırlayıp gönderirsiniz. Panelinizdeki <b>Sıradaki adım</b> kartları her zaman ne yapmanız gerektiğini gösterir.</p>
      <ol>
        <li><b>Hesap açın:</b> Kendi etkinliğiniz için <i>Bireysel</i>, müşterileriniz için <i>Firma</i> hesabı seçin.</li>
        <li><b>Etkinlik oluşturun:</b> Türü, isimleri, tarihi ve mekânı girin.</li>
        <li><b>Davetiyeyi tasarlayın,</b> davetlileri ekleyin ve <b>WhatsApp'tan gönderin.</b></li>
        <li><b>Cevapları takip edin:</b> Kim geliyor, kaç kişi, kim cevap vermedi, hepsi panelde.</li>
      </ol>
      <p className="hint">Her sayfada sağ üstteki <b>Yardım</b> menüsünden o sayfanın tanıtım turunu yeniden başlatabilirsiniz.</p>
    </>
  ) },
  { id: "etkinlik", icon: PartyPopper, color: "amber", title: "Etkinlik oluşturma", body: (
    <ul>
      <li><b>Etkinlik türü</b> başlığı ve hazır davet mesajını belirler (ör. "Düğünümüze Davetlisiniz"). Mesajı dilediğiniz gibi değiştirebilirsiniz.</li>
      <li><b>Adres</b> yazarsanız misafirler davetiyeden tek dokunuşla yol tarifi alır.</li>
      <li><b>Son cevap tarihi</b> geçtikten sonra misafirler cevap veremez.</li>
      <li><b>Açık LCV</b> açıksa listede olmayan kişiler de genel linkten adını yazarak katılım bildirebilir. WhatsApp gruplarında ve sosyal medyada paylaşırken idealdir.</li>
      <li>Bilgileri sonradan <b>Bilgiler</b> düğmesinden değiştirebilirsiniz. Davetiye görselindeki yazıyı güncellemek için tasarımı yeniden kaydedin.</li>
    </ul>
  ) },
  { id: "tasarim", icon: Palette, color: "", title: "Davetiye tasarımı", body: (
    <>
      <p>Düzenleyicide iki mod vardır:</p>
      <ul>
        <li><b>Kolay mod:</b> Bilgileri yazın, şablon seçin; yerleşimi Davetmatik ayarlar.</li>
        <li><b>Serbest mod:</b> Herhangi bir yazıya dokunup sürükleyin. Sağ panelden yazı tipi, boyut, renk, kalınlık ve gölge değiştirin, yeni yazı ekleyin. Ortaya yaklaşan yazı otomatik ortalanır.</li>
      </ul>
      <ul>
        <li><b>Fotoğraf:</b> "Fotoğraf yükle" ile kendi fotoğrafınızı arka plan yapın. Boş bir yere basılı tutup sürükleyerek konumlandırın; <i>Karartma</i> yazıların okunmasını kolaylaştırır.</li>
        <li><b>Nerede paylaşılacak?</b> Instagram/WhatsApp durum, Instagram gönderi, kare, baskı (A5) ve yatay boyutlar arasından seçin.</li>
        <li><b>Kaydet</b> dediğinizde görsel davetiye sayfanızda ve WhatsApp link önizlemesinde kullanılır. <b>PNG indir</b> ile Instagram'a da yükleyebilirsiniz.</li>
      </ul>
    </>
  ) },
  { id: "davetliler", icon: Users, color: "blue", title: "Davetli listesi", body: (
    <ul>
      <li><b>Tek tek ekleme:</b> Ad (veya "Yılmaz Ailesi"), telefon ve kaç kişilik davet olduğunu girin.</li>
      <li><b>Toplu ekleme:</b> Excel'deki listenizi kopyalayıp "Toplu ekle" alanına yapıştırın. Sıra: <i>Ad, telefon, kişi sayısı</i>. Telefon ve kişi sayısı isteğe bağlıdır; başlık satırı otomatik atlanır.</li>
      <li>Telefonu nasıl yazdığınız önemli değil: <code>0532…</code>, <code>532…</code>, <code>+90 532…</code> hepsi tanınır.</li>
      <li>Telefonla ya da yüz yüze cevap veren misafirin durumunu satırdaki kutudan elle değiştirebilirsiniz.</li>
    </ul>
  ) },
  { id: "gonderim", icon: MessageCircle, color: "green", title: "WhatsApp ile gönderim", body: (
    <ul>
      <li>Her davetlinin yanındaki yeşil <b>Gönder</b> düğmesi WhatsApp'ı o kişinin numarası ve hazır mesajla açar; size yalnızca WhatsApp'ta "Gönder"e basmak kalır.</li>
      <li>Mesajdaki link <b>kişiye özeldir</b>: misafir "Sayın Yılmaz Ailesi" diye karşılanır ve cevabı doğrudan onun satırına işlenir.</li>
      <li>Gönderdiğiniz kişiler "Gönderildi" olarak işaretlenir. <i>Gönderilmedi</i> sekmesi kimin kaldığını gösterir.</li>
      <li>Telefonu olmayan davetliler için <b>Link</b> düğmesiyle kişisel linki kopyalayıp istediğiniz yoldan iletin.</li>
      <li>Gruplar için <b>WhatsApp grubuna paylaş</b> düğmesi genel linki gönderir.</li>
    </ul>
  ) },
  { id: "takip", icon: BarChart3, color: "red", title: "Katılım (LCV) takibi", body: (
    <ul>
      <li>Üstteki kartlar <b>kaç kişinin geleceğini</b>, gelmeyenleri ve cevap bekleyenleri canlı gösterir.</li>
      <li>Her davetli için <b>gönderildi → açtı → cevapladı</b> zamanlarını görürsünüz. Açıp cevap vermeyenlere hatırlatma yapabilirsiniz.</li>
      <li>Misafirler cevaplarını aynı linkten <b>değiştirebilir</b>; not ve iyi dileklerini de bırakabilir.</li>
      <li><b>Excel</b> düğmesi tüm listeyi (durum, kişi sayısı, notlar, linkler) indirir. Salon ve catering ile paylaşmak için idealdir.</li>
    </ul>
  ) },
  { id: "sinav", icon: GraduationCap, color: "green", title: "Sınav / yarışma davetiyesi", body: (
    <ul>
      <li><b>Kurulum:</b> <Link href="/panel/yeni?sablon=siyer2027">Siyer Yarışması 2027 şablonunu</Link> açın. Kategoriler, kitaplar, önemli tarihler, ödüller ve resmî başvuru linki hazır gelir; kontrol edip <b>Kaydet</b>&apos;e basın. Kendi yarışmanız için türü <b>Sınav / Yarışma</b> seçip bölümleri doldurabilirsiniz.</li>
      <li>Başvuru <b>resmî sitede</b> yapılır: davetiyedeki “Başvuru formuna git” düğmesi oraya açılır. Davetiyede Genel, Kategoriler, Takvim, Ödüller ve Başvuru sekmeleri ile geri sayım bulunur.</li>
      <li><b>Davetliler:</b> listeyi Excel&apos;den kategorisiyle yapıştırın (ör. <i>Ahmet Yılmaz; 0532…; 2</i>). Kişi başvurunca davetiyesinden “Başvurumu yaptım”a dokunur; panelde <b>Başvurdu</b> olarak görünür. Telefonla bildirenleri durum kutusundan siz işaretleyebilirsiniz.</li>
      <li><b>Hatırlatmalar</b> sekmesi her mesajın ne zaman ve kime gideceğini gösterir (son başvuruya 1 hafta kala, yarın son gün, kategorinin kitabı, sınav yerleri, sınavdan önceki akşam, sonuçlar). Kişiye özel <b>WhatsApp</b> düğmesine basın ya da metni kopyalayıp gruba yapıştırın. <b>İstatistik</b> sekmesi kategorilere göre başvuru oranını gösterir.</li>
    </ul>
  ) },
  { id: "firma", icon: Building2, color: "blue", title: "Organizasyon firmaları için", body: (
    <ul>
      <li>Firma hesabında sınırsız müşteri etkinliği oluşturabilirsiniz; her etkinliğe <b>müşteri adı ve telefonu</b> eklenir (davetiyede görünmez).</li>
      <li>Panelde <b>Yaklaşan / Geçmiş</b> filtreleri ve müşteri, isim veya mekâna göre <b>arama</b> vardır.</li>
      <li>Üstteki özet tüm müşterilerinizdeki toplam davetli ve katılımcı sayısını gösterir.</li>
    </ul>
  ) },
];

const FAQ = [
  ["Misafirlerin uygulama indirmesi gerekiyor mu?", "Hayır. Davetiye telefonun tarayıcısında açılır; misafir sadece linke dokunur."],
  ["Davetiyeyi gönderdikten sonra değiştirebilir miyim?", "Evet. Tasarımı veya bilgileri güncellediğinizde aynı link yeni hâlini gösterir; tekrar göndermeniz gerekmez."],
  ["Misafir yanlış cevap verdi, ne yapmalı?", "Misafir kendi linkinden \"Cevabımı değiştir\" diyebilir; siz de panelden durumunu elle düzeltebilirsiniz."],
  ["Kişisel verilere ne oluyor?", "Davetli bilgileri yalnızca sizin etkinliğinizi yönetmek için kullanılır ve etkinliği sildiğinizde tamamen silinir. Ayrıntılar KVKK aydınlatma metnindedir."],
];

export default function Kilavuz() {
  return (
    <>
      <TopBar />
      <main className="container page">
        <div className="page-head">
          <div>
            <div className="eyebrow">Yardım merkezi</div>
            <h1>Kullanım kılavuzu</h1>
            <p className="muted" style={{ margin: "6px 0 0" }}>Davetmatik'i adım adım öğrenin. Uygulama içindeki tanıtım turlarını sağ üstteki <b>Yardım</b> menüsünden yeniden başlatabilirsiniz.</p>
          </div>
        </div>
        <div className="manual">
          <nav aria-label="Kılavuz bölümleri">
            {SECTIONS.map((s) => <a key={s.id} href={`#${s.id}`}><s.icon size={16} /> {s.title}</a>)}
            <a href="#sss"><CircleHelp size={16} /> Sık sorulan sorular</a>
          </nav>
          <div>
            {SECTIONS.map((s, i) => (
              <section key={s.id} id={s.id} className="card">
                <h2><span className={`icon-tile ${s.color}`}><s.icon size={18} /></span> <span className="muted small" style={{ fontWeight: 700 }}>{i + 1}.</span> {s.title}</h2>
                {s.body}
              </section>
            ))}
            <section id="sss" className="card faq">
              <h2><span className="icon-tile"><CircleHelp size={18} /></span> Sık sorulan sorular</h2>
              {FAQ.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}
            </section>
            <div className="card" style={{ display: "flex", gap: 14, alignItems: "center", flexWrap: "wrap" }}>
              <span className="icon-tile grad"><BookOpen size={18} /></span>
              <div style={{ flex: 1 }}><b>Hazır mısınız?</b><div className="small muted">İlk etkinliğinizi oluşturun; tanıtım turu sizi adım adım yönlendirecek.</div></div>
              <Link href="/panel/yeni" className="btn btn-grad">Etkinlik oluştur</Link>
            </div>
          </div>
        </div>
      </main>
    </>
  );
}
