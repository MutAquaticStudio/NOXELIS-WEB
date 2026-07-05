import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* Every route is prerendered (SSG); the commerce backend is an
     external Worker — so the site ships as pure static assets to
     Cloudflare Pages. */
  output: "export",
};

export default nextConfig;
