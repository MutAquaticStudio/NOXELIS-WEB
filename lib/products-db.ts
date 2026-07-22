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
  sort_order: number;
  active: number;
  catalog_status: string;
  created_at: string;
  updated_at: string;
};

export const CATALOG_STATUSES = ["LIVE", "HIDDEN", "ARCHIVED"] as const;
export type CatalogStatus = (typeof CATALOG_STATUSES)[number];

export type AdminProduct = Product & {
  active: boolean;
  catalogStatus: CatalogStatus;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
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
  };
}

function db() {
  return getCloudflareContext().env.DB;
}

function isCatalogStatus(value: string): value is CatalogStatus {
  return (CATALOG_STATUSES as readonly string[]).includes(value);
}

function rowCatalogStatus(row: ProductRow): CatalogStatus {
  return isCatalogStatus(row.catalog_status) ? row.catalog_status : row.active ? "LIVE" : "HIDDEN";
}

export async function getAllProducts(): Promise<Product[]> {
  const { results } = await db()
    .prepare("SELECT * FROM products WHERE active = 1 AND catalog_status = 'LIVE' ORDER BY sort_order")
    .all<ProductRow>();
  return results.map(rowToProduct);
}

export async function getProductById(id: string): Promise<Product | undefined> {
  const row = await db()
    .prepare("SELECT * FROM products WHERE id = ? AND active = 1 AND catalog_status = 'LIVE'")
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
  ] as const;
}

export async function createProduct(
  id: string,
  p: ProductInput,
  sortOrder: number,
  catalogStatus: CatalogStatus
) {
  const v = toRowValues(p);
  const active = catalogStatus === "LIVE";
  await db()
    .prepare(
      `INSERT INTO products (id, code, name, batch, tagline, concentration, volume, price, accord, behavior, visual_type, visual_level, notes_json, profile_json, evolution_json, molecules_json, story, sort_order, active, catalog_status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .bind(id, ...v, sortOrder, active ? 1 : 0, catalogStatus)
    .run();
}

export async function updateProduct(
  id: string,
  p: ProductInput,
  sortOrder: number,
  catalogStatus: CatalogStatus
) {
  const v = toRowValues(p);
  const active = catalogStatus === "LIVE";
  const result = await db()
    .prepare(
      `UPDATE products SET code=?, name=?, batch=?, tagline=?, concentration=?, volume=?, price=?, accord=?, behavior=?,
         visual_type=?, visual_level=?, notes_json=?, profile_json=?, evolution_json=?, molecules_json=?, story=?,
         sort_order=?, active=?, catalog_status=?, updated_at=datetime('now')
       WHERE id=?`
    )
    .bind(...v, sortOrder, active ? 1 : 0, catalogStatus, id)
    .run();
  return result.meta.changes === 1;
}

export async function setCatalogStatus(id: string, catalogStatus: CatalogStatus) {
  const result = await db()
    .prepare(
      "UPDATE products SET active = ?, catalog_status = ?, updated_at = datetime('now') WHERE id = ?"
    )
    .bind(catalogStatus === "LIVE" ? 1 : 0, catalogStatus, id)
    .run();
  return result.meta.changes === 1;
}

export async function moveProduct(id: string, direction: "up" | "down") {
  const products = (await getAllProductsForAdmin()).filter((product) => product.catalogStatus === "LIVE");
  const currentIndex = products.findIndex((product) => product.id === id);
  const targetIndex = direction === "up" ? currentIndex - 1 : currentIndex + 1;

  if (currentIndex < 0 || targetIndex < 0 || targetIndex >= products.length) return false;

  const current = products[currentIndex];
  const target = products[targetIndex];
  const result = await db()
    .prepare(
      `UPDATE products
       SET sort_order = CASE id WHEN ? THEN ? WHEN ? THEN ? END,
           updated_at = datetime('now')
       WHERE id IN (?, ?)`
    )
    .bind(current.id, target.sortOrder, target.id, current.sortOrder, current.id, target.id)
    .run();

  return result.meta.changes === 2;
}

export async function reorderProducts(ids: string[]) {
  const stmts = ids.map((id, i) =>
    db().prepare("UPDATE products SET sort_order = ? WHERE id = ?").bind(i, id)
  );
  await db().batch(stmts);
}

/* getAllProducts() filters live products for the storefront; admin needs
   every row including hidden and archived ones. */
export async function getAllProductsForAdmin(): Promise<AdminProduct[]> {
  const { results } = await db()
    .prepare("SELECT * FROM products ORDER BY sort_order")
    .all<ProductRow>();
  return results.map((row) => ({
    ...rowToProduct(row),
    active: !!row.active,
    catalogStatus: rowCatalogStatus(row),
    sortOrder: row.sort_order,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }));
}

export async function getProductByIdForAdmin(id: string): Promise<AdminProduct | undefined> {
  const row = await db().prepare("SELECT * FROM products WHERE id = ?").bind(id).first<ProductRow>();
  return row
    ? {
        ...rowToProduct(row),
        active: !!row.active,
        catalogStatus: rowCatalogStatus(row),
        sortOrder: row.sort_order,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
      }
    : undefined;
}
