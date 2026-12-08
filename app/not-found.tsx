import Link from "next/link";

export default function NotFound() {
  return (
    <main className="container" style={{ textAlign: "center", padding: "80px 20px" }}>
      <div style={{ fontSize: 48 }}>💌</div>
      <h1>Sayfa bulunamadı</h1>
      <p className="muted">Aradığınız davetiye veya sayfa mevcut değil ya da kaldırılmış olabilir.</p>
      <Link href="/" className="btn">Ana sayfa</Link>
    </main>
  );
}
