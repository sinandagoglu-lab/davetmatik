import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Paylaşımlı hosting (Nginx Unit) için tek klasörlük çıktı: .next/standalone (bkz. kurulum/paketle.sh)
  output: "standalone",
  // Nginx Unit (unit-http) yanıt başlıklarını farklı işlediği için Next'in gzip'i orada bozuk yanıt üretir;
  // paylaşımlı hosting paketi DAVETMATIK_COMPRESS=0 ile derlenir (sıkıştırmayı önündeki web sunucusu yapar).
  compress: process.env.DAVETMATIK_COMPRESS !== "0",
  serverExternalPackages: [],
  experimental: { serverActions: { bodySizeLimit: "10mb" } },
};

export default nextConfig;
