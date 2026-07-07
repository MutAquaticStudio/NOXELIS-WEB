export {};

/* Augments the wrangler-generated CloudflareEnv (cloudflare-env.d.ts)
   with secrets that intentionally aren't declared in wrangler.jsonc
   `vars` (so they're never committed in plaintext). Set for real via
   `wrangler secret put RESEND_API_KEY`; for local dev via .dev.vars. */
declare global {
  interface CloudflareEnv {
    RESEND_API_KEY?: string;
  }
}
