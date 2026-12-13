import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Static export deploys to Cloudflare Pages; headers and redirects live in public/_headers and public/_redirects.
  output: 'export',
  images: {
    unoptimized: true,
  },

  allowedDevOrigins: ["192.168.1.56", "10.70.103.95"],
};

export default nextConfig;