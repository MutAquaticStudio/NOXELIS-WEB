"use server";

import { createMagicLink } from "@/lib/auth";
import { sendMagicLinkEmail } from "@/lib/email";
import { headers } from "next/headers";

export type LoginFormState = { sent?: boolean; error?: string };

export async function requestMagicLinkAction(
  _prev: LoginFormState,
  formData: FormData
): Promise<LoginFormState> {
  const email = String(formData.get("email") ?? "").trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: "VALID EMAIL REQUIRED" };

  const token = await createMagicLink(email);
  const h = await headers();
  const origin = h.get("origin") ?? `https://${h.get("host")}`;
  const loginUrl = `${origin}/account/verify?token=${token}`;

  await sendMagicLinkEmail(email, loginUrl);
  return { sent: true };
}
