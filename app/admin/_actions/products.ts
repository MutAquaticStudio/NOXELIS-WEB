"use server";

import { redirect } from "next/navigation";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { hasAdminAccess } from "@/lib/admin-access";
import {
  createProduct,
  updateProduct,
  setActive,
  type ProductInput,
} from "@/lib/products-db";
import type { Product } from "@/lib/products";

const VISUAL_TYPES = new Set(["mineral", "voltage", "smoke"]);
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const IMAGE_EXT: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

/* undefined = no change (keep existing_image_url from parseForm), null =
   explicit removal (REMOVE IMAGE checked), string = newly uploaded photo. */
async function handleImageUpload(
  id: string,
  formData: FormData
): Promise<{ error: string } | { imageUrl: string | null | undefined }> {
  if (formData.get("remove_image") === "on") return { imageUrl: null };
  const file = formData.get("image_file");
  if (!(file instanceof File) || file.size === 0) return { imageUrl: undefined };
  if (file.size > MAX_IMAGE_BYTES) return { error: "IMAGE MUST BE UNDER 5MB" };
  const ext = IMAGE_EXT[file.type];
  if (!ext) return { error: "IMAGE MUST BE JPEG, PNG, OR WEBP" };

  const key = `bottles/${id}-${Date.now()}.${ext}`;
  await getCloudflareContext().env.MEDIA.put(key, await file.arrayBuffer(), {
    httpMetadata: { contentType: file.type },
  });
  return { imageUrl: `/media/${key}` };
}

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

function parseChangelog(v: FormDataEntryValue | null): Product["changelog"] {
  try {
    const parsed = JSON.parse(String(v ?? "[]"));
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map((c) => ({
        version: String(c.version ?? "").trim(),
        date: String(c.date ?? "").trim(),
        note: String(c.note ?? "").trim(),
      }))
      .filter((c) => c.version || c.date || c.note);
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
    imageUrl: String(formData.get("existing_image_url") ?? "").trim() || undefined,
    changelog: parseChangelog(formData.get("changelog_json")),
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

const FORBIDDEN: FormState = { error: "FORBIDDEN — NØXELIS ACCESS REQUIRED" };

export async function createProductAction(_prev: FormState, formData: FormData): Promise<FormState> {
  if (!(await hasAdminAccess())) return FORBIDDEN;
  const id = String(formData.get("id") ?? "").trim();
  if (!/^[a-z0-9-]+$/.test(id)) return { error: "ID MUST BE LOWERCASE LETTERS/NUMBERS/HYPHENS" };

  const input = parseForm(formData);
  const err = validateInput(input);
  if (err) return { error: err };

  const img = await handleImageUpload(id, formData);
  if ("error" in img) return { error: img.error };
  if (img.imageUrl !== undefined) input.imageUrl = img.imageUrl ?? undefined;

  const sortOrder = num(formData.get("sort_order"));
  await createProduct(id, input, sortOrder);
  redirect("/admin");
}

export async function updateProductAction(
  id: string,
  _prev: FormState,
  formData: FormData
): Promise<FormState> {
  if (!(await hasAdminAccess())) return FORBIDDEN;
  const input = parseForm(formData);
  const err = validateInput(input);
  if (err) return { error: err };

  const img = await handleImageUpload(id, formData);
  if ("error" in img) return { error: img.error };
  if (img.imageUrl !== undefined) input.imageUrl = img.imageUrl ?? undefined;

  await updateProduct(id, input);
  redirect("/admin");
}

export async function toggleActiveAction(id: string, active: boolean) {
  if (!(await hasAdminAccess())) return;
  await setActive(id, active);
}
