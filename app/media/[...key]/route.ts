import { getCloudflareContext } from "@opennextjs/cloudflare";

/* Serves product photos uploaded via /admin straight out of R2 — no
   public bucket domain to configure in the Cloudflare dashboard, just
   this route + the MEDIA binding (see wrangler.jsonc). */
export async function GET(_req: Request, { params }: { params: Promise<{ key: string[] }> }) {
  const { key } = await params;
  const obj = await getCloudflareContext().env.MEDIA.get(key.join("/"));
  if (!obj) return new Response("NOT FOUND", { status: 404 });

  return new Response(obj.body, {
    headers: {
      "Content-Type": obj.httpMetadata?.contentType ?? "application/octet-stream",
      "Cache-Control": "public, max-age=31536000, immutable",
      ETag: obj.httpEtag,
    },
  });
}
