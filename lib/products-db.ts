import "server-only";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import type { Product } from "./products";

/* Server-only D1-backed data access — the single source of truth for
   product data, shared by the public site and /admin. Never import
   this from a "use client" file (D1 is only reachable server-side);
   client code that needs prices goes through /api/products/summary
   instead (see lib/cart.ts). */

type ProductRow = {
  id: string;
  code: string;
  name: string;
  batch: string;
  tagline: string;
  concentration: string;
  volume: string;
  price: number;
  accord: string;
  behavior: string;
  visual_type: Product["visual"]["type"];
  visual_level: number;
  notes_json: string;
  profile_json: string;
  evolution_json: string;
  molecules_json: string;
  story: string;
  image_url: string | null;
  changelog_json: string;
  sort_order: number;
  active: number;
};

function rowToProduct(row: ProductRow): Product {
  return {
    id: row.id,
    code: row.code,
    name: row.name,
    batch: row.batch,
    tagline: row.tagline,
    concentration: row.concentration,
    volume: row.volume,
    price: row.price,
    accord: row.accord,
    behavior: row.behavior,
    visual: { type: row.visual_type, level: row.visual_level },
    notes: JSON.parse(row.notes_json),
    profile: JSON.parse(row.profile_json),
    evolution: JSON.parse(row.evolution_json),
    molecules: JSON.parse(row.molecules_json),
    story: row.story,
    imageUrl: row.image_url ?? undefined,
    changelog: JSON.parse(row.changelog_json),
  };
}

function db() {
  return getCloudflareContext().env.DB;
}

export async function getAllProducts(): Promise<Product[]> {
  const { results } = await db()
    .prepare("SELECT * FROM products WHERE active = 1 ORDER BY sort_order")
    .all<ProductRow>();
  return results.map(rowToProduct);
}

export async function getProductById(id: string): Promise<Product | undefined> {
  const row = await db()
    .prepare("SELECT * FROM products WHERE id = ? AND active = 1")
    .bind(id)
    .first<ProductRow>();
  return row ? rowToProduct(row) : undefined;
}

/* ── Admin write path ─────────────────────────────────────────── */

export type ProductInput = Omit<Product, "id"> & { id?: string };

function toRowValues(p: ProductInput) {
  return [
    p.code,
    p.name,
    p.batch,
    p.tagline,
    p.concentration,
    p.volume,
    p.price,
    p.accord,
    p.behavior,
    p.visual.type,
    p.visual.level,
    JSON.stringify(p.notes),
    JSON.stringify(p.profile),
    JSON.stringify(p.evolution),
    JSON.stringify(p.molecules),
    p.story,
    p.imageUrl ?? null,
    JSON.stringify(p.changelog),
  ] as const;
}

export async function createProduct(id: string, p: ProductInput, sortOrder: number) {
  const v = toRowValues(p);
  await db()
    .prepare(
      `INSERT INTO products (id, code, name, batch, tagline, concentration, volume, price, accord, behavior, visual_type, visual_level, notes_json, profile_json, evolution_json, molecules_json, story, image_url, changelog_json, sort_order, active)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`
    )
    .bind(id, ...v, sortOrder)
    .run();
}

export async function updateProduct(id: string, p: ProductInput) {
  const v = toRowValues(p);
  await db()
    .prepare(
      `UPDATE products SET code=?, name=?, batch=?, tagline=?, concentration=?, volume=?, price=?, accord=?, behavior=?,
         visual_type=?, visual_level=?, notes_json=?, profile_json=?, evolution_json=?, molecules_json=?, story=?, image_url=?, changelog_json=?,
         updated_at=datetime('now')
       WHERE id=?`
    )
    .bind(...v, id)
    .run();
}

export async function setActive(id: string, active: boolean) {
  await db()
    .prepare("UPDATE products SET active = ?, updated_at = datetime('now') WHERE id = ?")
    .bind(active ? 1 : 0, id)
    .run();
}

export async function reorderProducts(ids: string[]) {
  const stmts = ids.map((id, i) =>
    db().prepare("UPDATE products SET sort_order = ? WHERE id = ?").bind(i, id)
  );
  await db().batch(stmts);
}

/* getAllProducts() filters active=1 for the storefront; admin needs
   every row including hidden ones. */
export async function getAllProductsForAdmin(): Promise<(Product & { active: boolean; sortOrder: number })[]> {
  const { results } = await db()
    .prepare("SELECT * FROM products ORDER BY sort_order")
    .all<ProductRow>();
  return results.map((row) => ({
    ...rowToProduct(row),
    active: !!row.active,
    sortOrder: row.sort_order,
  }));
}

export async function getProductByIdForAdmin(id: string) {
  const row = await db().prepare("SELECT * FROM products WHERE id = ?").bind(id).first<ProductRow>();
  return row ? { ...rowToProduct(row), active: !!row.active, sortOrder: row.sort_order } : undefined;
}
