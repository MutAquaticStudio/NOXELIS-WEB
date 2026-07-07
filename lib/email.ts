import "server-only";
import { getCloudflareContext } from "@opennextjs/cloudflare";

/* Transactional email via Resend (swap providers here if NOX already
   has one — this is the only touchpoint). Without RESEND_API_KEY set
   (local dev, or before the one-time production setup), the link is
   logged instead of sent so the login flow is still fully testable. */

export async function sendMagicLinkEmail(email: string, loginUrl: string): Promise<void> {
  const apiKey = getCloudflareContext().env.RESEND_API_KEY;

  if (!apiKey) {
    console.log(`[email:dev] magic link for ${email} — ${loginUrl}`);
    return;
  }

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: "NØXELIS <account@noxelis.co>",
      to: email,
      subject: "NØXELIS — SIGN-IN LINK",
      text: `Sign in to your NØXELIS account:\n\n${loginUrl}\n\nExpires in 15 minutes. Ignore this if you didn't request it.`,
    }),
  });
  if (!res.ok) {
    throw new Error(`Resend API error: ${res.status} ${await res.text()}`);
  }
}
