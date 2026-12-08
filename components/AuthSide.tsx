import { Check } from "lucide-react";

export default function AuthSide({ title, items }: { title: React.ReactNode; items: string[] }) {
  return (
    <aside className="auth-side">
      <div className="eyebrow" style={{ color: "#f0abfc" }}>Davetmatik</div>
      <h2>{title}</h2>
      <ul>{items.map((i) => <li key={i}><Check size={18} /> {i}</li>)}</ul>
      <img src="/img/ornek-davetiye.webp" alt="" style={{ marginTop: 40, width: 220, borderRadius: 18, transform: "rotate(-4deg)", boxShadow: "0 30px 60px -20px rgba(0,0,0,.6)" }} />
    </aside>
  );
}
