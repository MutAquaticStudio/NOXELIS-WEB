import "server-only";
import { headers } from "next/headers";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { createRemoteJWKSet, jwtVerify, type JWTVerifyGetKey } from "jose";

/* Defence-in-depth for /admin. The primary gate is Cloudflare Access at
   the edge (see README); this independently verifies the JWT that
   Access injects, so a request reaching the Worker without passing
   Access (e.g. an unprotected *.workers.dev URL) is still rejected.

   Guards at the data layer rather than in Next middleware — OpenNext
   on Cloudflare doesn't run Node-runtime middleware, and checking here
   also covers server actions (which bypass layout rendering).

   Requires CF_ACCESS_TEAM_DOMAIN + CF_ACCESS_AUD (see lib/env.d.ts).
   When either is unset it falls OPEN — relying on edge Access alone —
   so admin isn't bricked before the vars are configured. */

const jwksCache = new Map<string, JWTVerifyGetKey>();
function jwks(teamDomain: string): JWTVerifyGetKey {
  let set = jwksCache.get(teamDomain);
  if (!set) {
    set = createRemoteJWKSet(new URL(`https://${teamDomain}/cdn-cgi/access/certs`));
    jwksCache.set(teamDomain, set);
  }
  return set;
}

function cookieValue(cookieHeader: string | null, name: string): string | undefined {
  if (!cookieHeader) return undefined;
  for (const part of cookieHeader.split(";")) {
    const [k, ...v] = part.trim().split("=");
    if (k === name) return v.join("=");
  }
  return undefined;
}

export async function hasAdminAccess(): Promise<boolean> {
  const { env } = getCloudflareContext();
  const teamDomain = env.CF_ACCESS_TEAM_DOMAIN;
  const aud = env.CF_ACCESS_AUD;

  // Not configured yet — defer entirely to edge Access.
  if (!teamDomain || !aud) return true;

  const h = await headers();
  const token = h.get("cf-access-jwt-assertion") ?? cookieValue(h.get("cookie"), "CF_Authorization");
  if (!token) return false;

  try {
    await jwtVerify(token, jwks(teamDomain), {
      audience: aud,
      issuer: `https://${teamDomain}`,
    });
    return true;
  } catch {
    return false;
  }
}
