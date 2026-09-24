import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Sembunyikan badge "N" dev tools yang menutupi sidebar.
  devIndicators: false,
  // Library parsing dokumen & mongoose dijalankan apa adanya di Node (tidak di-bundle).
  serverExternalPackages: ["pdf-parse", "officeparser", "mammoth", "mongoose", "pptxgenjs"],
  experimental: {
    serverActions: { bodySizeLimit: "110mb" },
    proxyClientMaxBodySize: "110mb",
  },
};

export default nextConfig;
