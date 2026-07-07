"use server";

import { revalidatePath } from "next/cache";
import { getSessionCustomer } from "@/lib/auth";
import { addWearLogEntry } from "@/lib/wear-log-db";
import { sealMemoryCapsule } from "@/lib/memory-capsule-db";

export type WearLogFormState = { error?: string; ok?: boolean };

function num(v: FormDataEntryValue | null): number | undefined {
  if (v === null || v === "") return undefined;
  const n = Number(v);
  return Number.isFinite(n) ? n : undefined;
}

export async function addWearLogAction(
  _prev: WearLogFormState,
  formData: FormData
): Promise<WearLogFormState> {
  const customer = await getSessionCustomer();
  if (!customer) return { error: "SESSION EXPIRED — SIGN IN AGAIN" };

  const productId = String(formData.get("product_id") ?? "").trim();
  const wornAt = String(formData.get("worn_at") ?? "").trim();
  const note = String(formData.get("note") ?? "").trim();
  const sealUntil = String(formData.get("seal_until") ?? "").trim();
  if (!productId) return { error: "SPECIMEN REQUIRED" };
  if (!wornAt) return { error: "DATE REQUIRED" };
  if (sealUntil && !note) return { error: "WRITE SOMETHING TO SEAL — THAT'S THE POINT" };
  if (sealUntil && sealUntil <= new Date().toISOString().slice(0, 10)) {
    return { error: "SEAL DATE MUST BE IN THE FUTURE" };
  }

  await addWearLogEntry({
    customerId: customer.id,
    productId,
    wornAt,
    observedProjection: num(formData.get("observed_projection")),
    observedLongevity: num(formData.get("observed_longevity")),
    note: note || undefined,
  });

  if (sealUntil) {
    await sealMemoryCapsule({
      customerId: customer.id,
      customerEmail: customer.email,
      productId,
      note,
      wornAt,
      deliverAt: sealUntil,
    });
  }

  revalidatePath("/account");
  return { ok: true };
}
