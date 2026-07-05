"use server";

import { redirect } from "next/navigation";
import {
  createProduct,
  updateProduct,
  setActive,
  type ProductInput,
} from "@/lib/products-db";
import type { Product } from "@/lib/products";

const VISUAL_TYPES = new Set(["mineral", "voltage", "smoke"]);

function parseCommaList(v: FormDataEntryValue | null): string[] {
  return String(v ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

function num(v: FormDataEntryValue | null, fallback = 0): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

function parseEvolution(v: FormDataEntryValue | null): Product["evolution"] {
  try {
    const parsed = JSON.parse(String(v ?? "[]"));
    if (!Array.isArray(parsed)) return [];
    return parsed.map((p) => ({
      t: String(p.t ?? ""),
      phase: String(p.phase ?? ""),
      d: String(p.d ?? ""),
      mix: [Number(p.mix?.[0]) || 0, Number(p.mix?.[1]) || 0, Number(p.mix?.[2]) || 0] as [
        number,
        number,
        number,
      ],
    }));
  } catch {
    return [];
  }
}

function parseForm(formData: FormData): ProductInput {
  return {
    code: String(formData.get("code") ?? "").trim(),
    name: String(formData.get("name") ?? "").trim(),
    batch: String(formData.get("batch") ?? "").trim(),
    tagline: String(formData.get("tagline") ?? "").trim(),
    concentration: String(formData.get("concentration") ?? "").trim(),
    volume: String(formData.get("volume") ?? "").trim(),
    price: num(formData.get("price")),
    accord: String(formData.get("accord") ?? "").trim(),
    behavior: String(formData.get("behavior") ?? "").trim(),
    visual: {
      type: String(formData.get("visual_type") ?? "mineral") as Product["visual"]["type"],
      level: num(formData.get("visual_level"), 0.5),
    },
    notes: {
      top: parseCommaList(formData.get("notes_top")),
      heart: parseCommaList(formData.get("notes_heart")),
      base: parseCommaList(formData.get("notes_base")),
    },
    profile: {
      projection: num(formData.get("profile_projection")),
      longevity: num(formData.get("profile_longevity")),
      volatility: num(formData.get("profile_volatility")),
      texture: String(formData.get("profile_texture") ?? "").trim(),
      temperature: String(formData.get("profile_temperature") ?? "").trim(),
      mood: String(formData.get("profile_mood") ?? "").trim(),
    },
    evolution: parseEvolution(formData.get("evolution_json")),
    molecules: parseCommaList(formData.get("molecules")),
    story: String(formData.get("story") ?? "").trim(),
  };
}

/* Manual validation, matching the orders Worker's terse style
   rather than pulling in a schema library. */
function validateInput(p: ProductInput): string | null {
  if (!p.code) return "CODE REQUIRED";
  if (!p.name) return "NAME REQUIRED";
  if (!p.batch) return "BATCH REQUIRED";
  if (!Number.isFinite(p.price) || p.price < 0) return "PRICE MUST BE A POSITIVE NUMBER";
  if (!VISUAL_TYPES.has(p.visual.type)) return "BAD VISUAL TYPE";
  if (p.visual.level < 0 || p.visual.level > 1) return "VISUAL LEVEL MUST BE 0–1";
  if (!p.evolution.length) return "AT LEAST ONE EVOLUTION PHASE IS REQUIRED";
  for (const ph of p.evolution) {
    if (!ph.t.trim() || !ph.phase.trim()) return "EVERY EVOLUTION PHASE NEEDS A TIME AND NAME";
  }
  return null;
}

export type FormState = { error?: string };

export async function createProductAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const id = String(formData.get("id") ?? "").trim();
  if (!/^[a-z0-9-]+$/.test(id)) return { error: "ID MUST BE LOWERCASE LETTERS/NUMBERS/HYPHENS" };

  const input = parseForm(formData);
  const err = validateInput(input);
  if (err) return { error: err };

  const sortOrder = num(formData.get("sort_order"));
  await createProduct(id, input, sortOrder);
  redirect("/admin");
}

export async function updateProductAction(
  id: string,
  _prev: FormState,
  formData: FormData
): Promise<FormState> {
  const input = parseForm(formData);
  const err = validateInput(input);
  if (err) return { error: err };

  await updateProduct(id, input);
  redirect("/admin");
}

export async function toggleActiveAction(id: string, active: boolean) {
  await setActive(id, active);
}
