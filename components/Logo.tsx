import Link from "next/link";
import { MailOpen } from "lucide-react";

export default function Logo({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="logo">
      <span className="logo-mark"><MailOpen size={17} strokeWidth={2.4} /></span>
      Davetmatik
    </Link>
  );
}
