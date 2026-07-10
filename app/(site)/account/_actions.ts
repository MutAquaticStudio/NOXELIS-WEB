"use server";

import { revalidatePath } from "next/cache";
import { getSessionCustomer } from "@/lib/auth";
import { addWearLogEntry } from "@/lib/wear-log-db";
import { sealMemoryCapsule } from "@/lib/memory-capsule-db";
import { getOwnedProductIds } from "@/lib/orders-db";

export type WearLogFormState = { error?: string; ok?: boolean };

/* Observations feed the public variance readout, so values are
   clamped to the same 0–1 scale as the engineered spec — the slider
   already enforces this client-side, this is the server backstop. */
function clamped01(v: FormDataEntryValue | null): number | undefined {
  if (v === null || v === "") return undefined;
  const n = Number(v);
  if (!Number.isFinite(n)) return undefined;
  return Math.min(1, Math.max(0, n));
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

  // Only specimens actually on this customer's orders may be logged —
  // otherwise anyone with an account could poison the public variance.
  const owned = await getOwnedProductIds(customer.email);
  if (!owned.has(productId)) return { error: "YOU CAN ONLY LOG A SPECIMEN YOU'VE ORDERED" };

  await addWearLogEntry({
    customerId: customer.id,
    productId,
    wornAt,
    observedProjection: clamped01(formData.get("observed_projection")),
    observedLongevity: clamped01(formData.get("observed_longevity")),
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
