import TopBar from "@/components/TopBar";

export const metadata = { title: "KVKK Aydınlatma Metni" };

export default function Kvkk() {
  return (
    <>
      <TopBar />
      <main className="container page" style={{ maxWidth: 760 }}>
        <div className="card">
          <h1 style={{ marginTop: 0 }}>KVKK Aydınlatma Metni</h1>
          <div className="alert alert-error">Taslak metindir. Yayına almadan önce bir hukukçuya kontrol ettirilmelidir.</div>
          <p>Davetmatik, 6698 sayılı Kişisel Verilerin Korunması Kanunu kapsamında veri sorumlusu sıfatıyla aşağıdaki kişisel verileri işler:</p>
          <ul>
            <li><b>Hesap sahipleri:</b> ad soyad, e-posta, telefon, firma adı — hizmetin sunulması ve hesabın yönetimi amacıyla.</li>
            <li><b>Davetliler:</b> ad soyad, telefon, katılım durumu ve notu — yalnızca davet sahibinin etkinliğini yönetebilmesi amacıyla. Davetli verileri davet sahibi tarafından sisteme girilir; davet sahibi bu verileri paylaşma yetkisine sahip olduğunu kabul eder.</li>
          </ul>
          <p>Veriler üçüncü kişilerle pazarlama amacıyla paylaşılmaz. Etkinlik silindiğinde ilgili davetli verileri de silinir. KVKK'nın 11. maddesindeki haklarınız için bizimle iletişime geçebilirsiniz.</p>
        </div>
      </main>
    </>
  );
}
