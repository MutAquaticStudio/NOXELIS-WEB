"use server";

import { createBespokeRequest } from "@/lib/bespoke-db";

export type BespokeFormState = { error?: string; requestId?: string };

function num(v: FormDataEntryValue | null): number | undefined {
  if (v === null || v === "") return undefined;
  const n = Number(v);
  return Number.isFinite(n) ? n : undefined;
}

export async function submitBespokeRequestAction(
  _prev: BespokeFormState,
  formData: FormData
): Promise<BespokeFormState> {
  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim();
  if (name.length < 2) return { error: "NAME REQUIRED" };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: "VALID EMAIL REQUIRED" };

  const moodNotes = String(formData.get("mood_notes") ?? "").trim();
  const hasCoords =
    formData.get("projection") !== null && formData.get("projection") !== "";

  const requestId = await createBespokeRequest({
    name,
    email,
    phone: String(formData.get("phone") ?? "").trim() || undefined,
    desiredProjection: num(formData.get("projection")),
    desiredLongevity: num(formData.get("longevity")),
    desiredVolatility: num(formData.get("volatility")),
    moodNotes: moodNotes || undefined,
    budget: String(formData.get("budget") ?? "").trim() || undefined,
    source: hasCoords ? "calibration" : "direct",
  });

  return { requestId };
}
