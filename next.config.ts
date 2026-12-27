import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Static export deploys to Cloudflare Pages; headers and redirects live in public/_headers and public/_redirects.
  output: 'export',
  poweredByHeader: false,
  productionBrowserSourceMaps: false,
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
