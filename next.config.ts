import type { NextConfig } from "next";

/* Phase 7: real SSR on Cloudflare Workers via @opennextjs/cloudflare —
   product data is read per-request from D1, so the site can no longer
   be a static export. */
const nextConfig: NextConfig = {};

export default nextConfig;
