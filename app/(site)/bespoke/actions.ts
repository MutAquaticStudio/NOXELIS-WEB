"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import {
  createBespokeRequest,
  hasPublicBespokeSubmission,
  type BespokeRequestInput,
} from "@/lib/bespoke-db";

export type PublicBespokeFormState = { error?: string };

function textValue(formData: FormData, name: string, maxLength: number) {
  return String(formData.get(name) ?? "").trim().slice(0, maxLength);
}

function optionalText(formData: FormData, name: string, maxLength: number) {
  const value = textValue(formData, name, maxLength);
  return value || null;
}

function parseBudget(formData: FormData): number | null | "INVALID" {
  const raw = textValue(formData, "budget_usd", 16);
  if (!raw) return null;
  const value = Number(raw);
  return Number.isInteger(value) && value >= 0 && value <= 1_000_000 ? value : "INVALID";
}

async function publicSubmissionKey(email: string) {
  const requestHeaders = await headers();
  const visitor =
    requestHeaders.get("cf-connecting-ip") ?? requestHeaders.get("x-forwarded-for") ?? "unknown";
  const day = new Date().toISOString().slice(0, 10);
  const bytes = new TextEncoder().encode(`${visitor}\u0000${email}\u0000${day}`);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest), (value) => value.toString(16).padStart(2, "0")).join("");
}

export async function submitPublicBespokeAction(
  _prev: PublicBespokeFormState,
  formData: FormData
): Promise<PublicBespokeFormState> {
  /* This field remains visually hidden. A completed value is treated as a
     successful no-op so automated clients get no useful feedback. */
  if (textValue(formData, "company", 120)) redirect("/bespoke?notice=REQUEST_RECEIVED");

  const input: BespokeRequestInput = {
    clientName: textValue(formData, "client_name", 120),
    clientEmail: textValue(formData, "client_email", 254).toLocaleLowerCase(),
    clientPhone: optionalText(formData, "client_phone", 40),
    brief: textValue(formData, "brief", 4000),
    budgetUsd: null,
    targetDate: optionalText(formData, "target_date", 10),
    internalNotes: null,
  };
  const budget = parseBudget(formData);

  if (!input.clientName || !input.clientEmail || !input.brief)
    return { error: "NAME, EMAIL, AND BRIEF ARE REQUIRED" };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.clientEmail))
    return { error: "ENTER A VALID EMAIL ADDRESS" };
  if (budget === "INVALID") return { error: "BUDGET MUST BE A WHOLE USD AMOUNT" };
  if (input.targetDate && !/^\d{4}-\d{2}-\d{2}$/.test(input.targetDate))
    return { error: "TARGET DATE IS INVALID" };
  input.budgetUsd = budget;

  const submissionKey = await publicSubmissionKey(input.clientEmail);
  if (await hasPublicBespokeSubmission(submissionKey))
    return { error: "A REQUEST FROM THIS CONTACT HAS ALREADY BEEN RECEIVED TODAY" };

  try {
    await createBespokeRequest(`BSP-${crypto.randomUUID()}`, input, submissionKey);
  } catch (error) {
    if (error instanceof Error && error.message.includes("UNIQUE constraint failed"))
      return { error: "A REQUEST FROM THIS CONTACT HAS ALREADY BEEN RECEIVED TODAY" };
    return { error: "REQUEST COULD NOT BE LOGGED. TRY AGAIN." };
  }

  redirect("/bespoke?notice=REQUEST_RECEIVED");
}
