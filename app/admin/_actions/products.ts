"use server";

import { redirect } from "next/navigation";
import {
  createProduct,
  CATALOG_STATUSES,
  getProductByIdForAdmin,
  moveProduct,
  setCatalogStatus,
  type CatalogStatus,
  type ProductInput,
  updateProduct,
} from "@/lib/products-db";
import type { Product } from "@/lib/products";

const VISUAL_TYPES = new Set(["mineral", "voltage", "smoke"]);

function parseCommaList(v: FormDataEntryValue | null): string[] {
  return String(v ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

function numberValue(v: FormDataEntryValue | null): number {
  const value = String(v ?? "").trim();
  return value ? Number(value) : Number.NaN;
}

function parseEvolution(v: FormDataEntryValue | null): Product["evolution"] {
  try {
    const parsed = JSON.parse(String(v ?? "[]"));
    if (!Array.isArray(parsed)) return [];
    return parsed.map((p) => ({
      t: String(p.t ?? ""),
      phase: String(p.phase ?? ""),
      d: String(p.d ?? ""),
      mix: [Number(p.mix?.[0]), Number(p.mix?.[1]), Number(p.mix?.[2])] as [
        number,
        number,
        number,
      ],
    }));
  } catch {
    return [];
  }
}

/* The public dossier intentionally renders only prototype-style <em>
   markup. Store no other HTML from the operations form. */
function sanitizeStory(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/&lt;(\/?em)&gt;/gi, "<$1>");
}

function parseForm(formData: FormData): ProductInput {
  return {
    code: String(formData.get("code") ?? "").trim(),
    name: String(formData.get("name") ?? "").trim(),
    batch: String(formData.get("batch") ?? "").trim(),
    tagline: String(formData.get("tagline") ?? "").trim(),
    concentration: String(formData.get("concentration") ?? "").trim(),
    volume: String(formData.get("volume") ?? "").trim(),
    price: numberValue(formData.get("price")),
    accord: String(formData.get("accord") ?? "").trim(),
    behavior: String(formData.get("behavior") ?? "").trim(),
    visual: {
      type: String(formData.get("visual_type") ?? "mineral") as Product["visual"]["type"],
      level: numberValue(formData.get("visual_level")),
    },
    notes: {
      top: parseCommaList(formData.get("notes_top")),
      heart: parseCommaList(formData.get("notes_heart")),
      base: parseCommaList(formData.get("notes_base")),
    },
    profile: {
      projection: numberValue(formData.get("profile_projection")),
      longevity: numberValue(formData.get("profile_longevity")),
      volatility: numberValue(formData.get("profile_volatility")),
      texture: String(formData.get("profile_texture") ?? "").trim(),
      temperature: String(formData.get("profile_temperature") ?? "").trim(),
      mood: String(formData.get("profile_mood") ?? "").trim(),
    },
    evolution: parseEvolution(formData.get("evolution_json")),
    molecules: parseCommaList(formData.get("molecules")),
    story: sanitizeStory(String(formData.get("story") ?? "").trim()),
  };
}

/* Manual validation keeps the Server Action contract independent of a
   client-side form and matches the orders Worker's terse error style. */
function validateInput(p: ProductInput): string | null {
  const required = [
    [p.code, "CODE"],
    [p.name, "NAME"],
    [p.batch, "BATCH"],
    [p.tagline, "TAGLINE"],
    [p.concentration, "CONCENTRATION"],
    [p.volume, "VOLUME"],
    [p.accord, "ACCORD"],
    [p.behavior, "SKIN BEHAVIOR"],
    [p.profile.texture, "TEXTURE"],
    [p.profile.temperature, "TEMPERATURE"],
    [p.profile.mood, "MOOD"],
    [p.story, "STORY"],
  ] as const;
  for (const [value, label] of required) {
    if (!value.trim()) return `${label} REQUIRED`;
  }
  if (!Number.isInteger(p.price) || p.price <= 0) return "PRICE MUST BE A POSITIVE WHOLE USD AMOUNT";
  if (!VISUAL_TYPES.has(p.visual.type)) return "BAD VISUAL TYPE";

  const weights = [
    [p.visual.level, "VISUAL LEVEL"],
    [p.profile.projection, "PROJECTION"],
    [p.profile.longevity, "LONGEVITY"],
    [p.profile.volatility, "VOLATILITY"],
  ] as const;
  for (const [value, label] of weights) {
    if (!Number.isFinite(value) || value < 0 || value > 1) return `${label} MUST BE BETWEEN 0 AND 1`;
  }

  if (!p.notes.top.length || !p.notes.heart.length || !p.notes.base.length)
    return "TOP, HEART, AND BASE NOTES ARE REQUIRED";
  if (!p.molecules.length) return "AT LEAST ONE MOLECULE IS REQUIRED";
  if (!p.evolution.length) return "AT LEAST ONE EVOLUTION PHASE IS REQUIRED";
  if (p.evolution.length > 12) return "EVOLUTION IS LIMITED TO 12 PHASES";

  const times = new Set<string>();
  for (const phase of p.evolution) {
    const time = phase.t.trim();
    if (!/^\d{2}:\d{2}$/.test(time)) return "EVOLUTION TIMES MUST USE HH:MM";
    if (times.has(time)) return "EVOLUTION TIMES MUST BE UNIQUE";
    times.add(time);
    if (!phase.phase.trim() || !phase.d.trim()) return "EVERY EVOLUTION PHASE NEEDS A NAME AND DESCRIPTION";
    if (
      phase.mix.length !== 3 ||
      phase.mix.some((value) => !Number.isFinite(value) || value < 0 || value > 1)
    )
      return "EVERY EVOLUTION MIX MUST CONTAIN THREE VALUES FROM 0 TO 1";
  }
  return null;
}

function parseSortOrder(formData: FormData): number | null {
  const value = numberValue(formData.get("sort_order"));
  return Number.isInteger(value) && value >= 0 ? value : null;
}

function parseCatalogStatus(value: FormDataEntryValue | null): CatalogStatus | null {
  const status = String(value ?? "LIVE");
  return (CATALOG_STATUSES as readonly string[]).includes(status) ? (status as CatalogStatus) : null;
}

export type FormState = { error?: string };

export async function createProductAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const id = String(formData.get("id") ?? "").trim();
  if (!/^[a-z0-9-]+$/.test(id)) return { error: "ID MUST BE LOWERCASE LETTERS, NUMBERS, OR HYPHENS" };

  const input = parseForm(formData);
  const error = validateInput(input);
  if (error) return { error };

  const sortOrder = parseSortOrder(formData);
  if (sortOrder === null) return { error: "SORT ORDER MUST BE A NON-NEGATIVE WHOLE NUMBER" };
  const catalogStatus = parseCatalogStatus(formData.get("catalog_status"));
  if (!catalogStatus) return { error: "INVALID CATALOG STATUS" };
  if (await getProductByIdForAdmin(id)) return { error: "SPECIMEN ID ALREADY EXISTS" };

  try {
    await createProduct(id, input, sortOrder, catalogStatus);
  } catch {
    return { error: "SPECIMEN COULD NOT BE CREATED. CHECK THE ID AND TRY AGAIN." };
  }

  redirect("/admin?notice=SPECIMEN_CREATED");
}

export async function updateProductAction(
  id: string,
  _prev: FormState,
  formData: FormData
): Promise<FormState> {
  const input = parseForm(formData);
  const error = validateInput(input);
  if (error) return { error };

  const sortOrder = parseSortOrder(formData);
  if (sortOrder === null) return { error: "SORT ORDER MUST BE A NON-NEGATIVE WHOLE NUMBER" };
  const catalogStatus = parseCatalogStatus(formData.get("catalog_status"));
  if (!catalogStatus) return { error: "INVALID CATALOG STATUS" };

  const updated = await updateProduct(id, input, sortOrder, catalogStatus);
  if (!updated) return { error: "SPECIMEN NOT FOUND OR ALREADY CHANGED" };

  redirect("/admin?notice=SPECIMEN_UPDATED");
}

export async function setCatalogStatusAction(id: string, nextStatus: CatalogStatus) {
  if (!/^[a-z0-9-]+$/.test(id)) redirect("/admin?error=INVALID_SPECIMEN");
  if (!(CATALOG_STATUSES as readonly string[]).includes(nextStatus))
    redirect("/admin?error=INVALID_CATALOG_STATUS");
  const updated = await setCatalogStatus(id, nextStatus);
  if (!updated) redirect("/admin?error=SPECIMEN_NOT_FOUND");
  const notice =
    nextStatus === "LIVE"
      ? "SPECIMEN_PUBLISHED"
      : nextStatus === "HIDDEN"
        ? "SPECIMEN_HIDDEN"
        : "SPECIMEN_ARCHIVED";
  redirect(`/admin?notice=${notice}`);
}

export async function moveProductAction(id: string, direction: "up" | "down") {
  if (!/^[a-z0-9-]+$/.test(id) || (direction !== "up" && direction !== "down"))
    redirect("/admin?error=INVALID_REORDER_REQUEST");
  const moved = await moveProduct(id, direction);
  if (!moved) redirect("/admin?error=REORDER_NOT_APPLIED");
  redirect("/admin?notice=SPECIMEN_REORDERED");
}
