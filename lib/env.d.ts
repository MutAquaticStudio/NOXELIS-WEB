export {};

/* Augments the wrangler-generated CloudflareEnv (cloudflare-env.d.ts)
   with secrets that intentionally aren't declared in wrangler.jsonc
   `vars` (so they're never committed in plaintext). Set for real via
   `wrangler secret put RESEND_API_KEY`; for local dev via .dev.vars. */
declare global {
  interface CloudflareEnv {
    RESEND_API_KEY?: string;
    /* Cloudflare Access defence-in-depth for /admin (see middleware.ts).
       Both must be set for the middleware to verify JWTs; when either is
       missing it falls open to edge Access only. Not secret. */
    CF_ACCESS_TEAM_DOMAIN?: string; // e.g. "noxelis.cloudflareaccess.com"
    CF_ACCESS_AUD?: string; // Access application AUD tag
  }
}
