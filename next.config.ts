import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Paylaşımlı hosting (Nginx Unit) için tek klasörlük çıktı: .next/standalone (bkz. kurulum/paketle.sh)
  output: "standalone",
  serverExternalPackages: [],
  experimental: { serverActions: { bodySizeLimit: "10mb" } },
};

export default nextConfig;
