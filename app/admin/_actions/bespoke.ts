"use server";

import { redirect } from "next/navigation";
import {
  BESPOKE_STATUSES,
  createBespokeRequest,
  transitionBespokeStatus,
  type BespokeRequestInput,
  type BespokeStatus,
} from "@/lib/bespoke-db";

export type BespokeFormState = { error?: string };

const ALLOWED_TRANSITIONS: Record<BespokeStatus, readonly BespokeStatus[]> = {
  NEW: ["CONSULTING", "CLOSED"],
  CONSULTING: ["QUOTED", "CLOSED"],
  QUOTED: ["CONFIRMED", "CLOSED"],
  CONFIRMED: ["CLOSED"],
  CLOSED: [],
};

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

function isBespokeStatus(value: string): value is BespokeStatus {
  return (BESPOKE_STATUSES as readonly string[]).includes(value);
}

export async function createBespokeAction(
  _prev: BespokeFormState,
  formData: FormData
): Promise<BespokeFormState> {
  const input: BespokeRequestInput = {
    clientName: textValue(formData, "client_name", 120),
    clientEmail: textValue(formData, "client_email", 254).toLocaleLowerCase(),
    clientPhone: optionalText(formData, "client_phone", 40),
    brief: textValue(formData, "brief", 4000),
    budgetUsd: null,
    targetDate: optionalText(formData, "target_date", 10),
    internalNotes: optionalText(formData, "internal_notes", 4000),
  };
  const budget = parseBudget(formData);
  if (!input.clientName || !input.clientEmail || !input.brief) return { error: "CLIENT NAME, EMAIL, AND BRIEF ARE REQUIRED" };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.clientEmail)) return { error: "ENTER A VALID EMAIL ADDRESS" };
  if (budget === "INVALID") return { error: "BUDGET MUST BE A WHOLE USD AMOUNT" };
  if (input.targetDate && !/^\d{4}-\d{2}-\d{2}$/.test(input.targetDate)) return { error: "TARGET DATE IS INVALID" };
  input.budgetUsd = budget;

  try {
    await createBespokeRequest(`BSP-${crypto.randomUUID()}`, input);
  } catch {
    return { error: "BESPOKE REQUEST COULD NOT BE SAVED. TRY AGAIN." };
  }

  redirect("/admin/bespoke?notice=BESPOKE_REQUEST_CREATED");
}

export async function transitionBespokeStatusAction(
  id: string,
  from: BespokeStatus,
  to: BespokeStatus
) {
  if (
    !/^BSP-[0-9a-f-]{36}$/.test(id) ||
    !isBespokeStatus(from) ||
    !isBespokeStatus(to) ||
    !ALLOWED_TRANSITIONS[from].includes(to)
  )
    redirect("/admin/bespoke?error=INVALID_BESPOKE_TRANSITION");

  const updated = await transitionBespokeStatus(id, from, to);
  if (!updated) redirect("/admin/bespoke?error=BESPOKE_STATUS_CHANGED_BY_ANOTHER_SESSION");

  redirect(`/admin/bespoke?notice=BESPOKE_MARKED_${to}`);
}
