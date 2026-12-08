import type { Metadata, Viewport } from "next";
import "./globals.css";
import "./styles/themes.css";
import "./styles/davetiye.css";
import "./styles/panel.css";

export const metadata: Metadata = {
  title: { default: "Davetmatik — Dijital davetiye ve LCV", template: "%s · Davetmatik" },
  description: "Davetiyeni dakikalar içinde hazırla, WhatsApp'tan gönder, kimin geleceğini anlık gör.",
};
export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="tr" data-scroll-behavior="smooth">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=Great+Vibes&family=Playfair+Display:wght@400;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
