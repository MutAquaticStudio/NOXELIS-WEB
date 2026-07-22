import Link from "next/link";
import { CATALOG_STATUSES, getAllProductsForAdmin, type CatalogStatus } from "@/lib/products-db";
import { money } from "@/lib/products";
import { moveProductAction, setCatalogStatusAction } from "./_actions/products";

const NOTICES: Record<string, string> = {
  SPECIMEN_CREATED: "SPECIMEN CREATED",
  SPECIMEN_UPDATED: "SPECIMEN SAVED",
  SPECIMEN_PUBLISHED: "SPECIMEN PUBLISHED",
  SPECIMEN_HIDDEN: "SPECIMEN HIDDEN FROM STOREFRONT",
  SPECIMEN_ARCHIVED: "SPECIMEN ARCHIVED",
  SPECIMEN_REORDERED: "STOREFRONT ORDER UPDATED",
};

const ERRORS: Record<string, string> = {
  INVALID_SPECIMEN: "INVALID SPECIMEN REQUEST",
  SPECIMEN_NOT_FOUND: "SPECIMEN NO LONGER EXISTS",
  INVALID_REORDER_REQUEST: "INVALID REORDER REQUEST",
  REORDER_NOT_APPLIED: "REORDER COULD NOT BE APPLIED",
  INVALID_CATALOG_STATUS: "INVALID CATALOG STATUS",
};

function isCatalogStatus(value: string | undefined): value is CatalogStatus {
  return !!value && (CATALOG_STATUSES as readonly string[]).includes(value);
}

type AdminSearch = {
  q?: string;
  status?: string;
  notice?: string;
  error?: string;
};

export default async function AdminPage({ searchParams }: { searchParams: Promise<AdminSearch> }) {
  const [products, params] = await Promise.all([getAllProductsForAdmin(), searchParams]);
  const query = (params.q ?? "").trim().toLocaleLowerCase().slice(0, 100);
  const status = isCatalogStatus(params.status) ? params.status : "all";
  const filtered = products.filter((product) => {
    const matchesStatus = status === "all" || product.catalogStatus === status;
    const searchable = `${product.id} ${product.code} ${product.name} ${product.accord}`.toLocaleLowerCase();
    return matchesStatus && (!query || searchable.includes(query));
  });
  const counts = products.reduce<Record<CatalogStatus, number>>(
    (acc, product) => ({ ...acc, [product.catalogStatus]: acc[product.catalogStatus] + 1 }),
    { LIVE: 0, HIDDEN: 0, ARCHIVED: 0 }
  );
  const notice = params.notice ? NOTICES[params.notice] : undefined;
  const error = params.error ? ERRORS[params.error] : undefined;

  return (
    <div className="admin-page">
      <div className="admin-head">
        <div>
          <p className="admin-kicker">CATALOG CONTROL</p>
          <h1>PRODUCTS</h1>
        </div>
        <Link className="admin-btn" href="/admin/new">
          + NEW SPECIMEN
        </Link>
      </div>

      {(notice || error) && <div className={error ? "admin-error" : "admin-notice"}>{error ?? notice}</div>}

      <div className="admin-summary admin-catalog-summary" aria-label="Catalog summary">
        <div>
          <span>TOTAL</span>
          <b>{products.length}</b>
        </div>
        {CATALOG_STATUSES.map((item) => (
          <div key={item}>
            <span>{item}</span>
            <b>{counts[item]}</b>
          </div>
        ))}
      </div>

      <form className="admin-filter" action="/admin">
        <label>
          SEARCH CATALOG
          <input name="q" defaultValue={params.q} placeholder="CODE, NAME, ACCORD" />
        </label>
        <label>
          STATUS
          <select name="status" defaultValue={status}>
            <option value="all">ALL</option>
            {CATALOG_STATUSES.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </label>
        <button className="admin-btn" type="submit">
          FILTER
        </button>
      </form>

      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th>CODE</th>
              <th>SPECIMEN</th>
              <th>PRICE</th>
              <th>ORDER</th>
              <th>STATUS</th>
              <th>UPDATED</th>
              <th>OPERATIONS</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((product) => {
              const liveProducts = products.filter((item) => item.catalogStatus === "LIVE");
              const index = liveProducts.findIndex((item) => item.id === product.id);
              return (
                <tr key={product.id}>
                  <td className="mono">{product.code}</td>
                  <td>
                    <strong>{product.name}</strong>
                    <span className="admin-subline">{product.accord}</span>
                  </td>
                  <td className="mono">{money(product.price)}</td>
                  <td className="mono">{product.sortOrder}</td>
                  <td>
                    <span className={`admin-badge admin-catalog-badge ${product.catalogStatus.toLocaleLowerCase()}`}>
                      {product.catalogStatus}
                    </span>
                  </td>
                  <td className="mono admin-date">{product.updatedAt}</td>
                  <td className="admin-row-actions">
                    <Link href={`/admin/${product.id}/edit`}>EDIT</Link>
                    {product.catalogStatus === "LIVE" && (
                      <Link href={`/specimen/${product.id}`} target="_blank">
                        VIEW
                      </Link>
                    )}
                    {product.catalogStatus === "LIVE" && (
                      <>
                        <form action={setCatalogStatusAction.bind(null, product.id, "HIDDEN")}>
                          <button type="submit" className="admin-link-btn">HIDE</button>
                        </form>
                        <form action={setCatalogStatusAction.bind(null, product.id, "ARCHIVED")}>
                          <button type="submit" className="admin-link-btn">ARCHIVE</button>
                        </form>
                        <form action={moveProductAction.bind(null, product.id, "up")}>
                          <button
                            type="submit"
                            className="admin-icon-btn"
                            aria-label={`Move ${product.name} up`}
                            disabled={index === 0}
                          >
                            UP
                          </button>
                        </form>
                        <form action={moveProductAction.bind(null, product.id, "down")}>
                          <button
                            type="submit"
                            className="admin-icon-btn"
                            aria-label={`Move ${product.name} down`}
                            disabled={index === liveProducts.length - 1}
                          >
                            DOWN
                          </button>
                        </form>
                      </>
                    )}
                    {product.catalogStatus === "HIDDEN" && (
                      <>
                        <form action={setCatalogStatusAction.bind(null, product.id, "LIVE")}>
                          <button type="submit" className="admin-link-btn">PUBLISH</button>
                        </form>
                        <form action={setCatalogStatusAction.bind(null, product.id, "ARCHIVED")}>
                          <button type="submit" className="admin-link-btn">ARCHIVE</button>
                        </form>
                      </>
                    )}
                    {product.catalogStatus === "ARCHIVED" && (
                      <form action={setCatalogStatusAction.bind(null, product.id, "HIDDEN")}>
                        <button type="submit" className="admin-link-btn">RESTORE TO HIDDEN</button>
                      </form>
                    )}
                  </td>
                </tr>
              );
            })}
            {!filtered.length && (
              <tr>
                <td className="admin-empty" colSpan={7}>
                  NO SPECIMENS MATCH THIS FILTER
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
