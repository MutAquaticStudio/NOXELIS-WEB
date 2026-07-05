import Link from "next/link";
import { getAllProductsForAdmin } from "@/lib/products-db";
import { money } from "@/lib/products";
import { toggleActiveAction } from "./_actions/products";

export default async function AdminPage() {
  const products = await getAllProductsForAdmin();

  return (
    <div className="admin-page">
      <div className="admin-head">
        <h1>PRODUCTS</h1>
        <Link className="admin-btn" href="/admin/new">
          + NEW SPECIMEN
        </Link>
      </div>
      <table className="admin-table">
        <thead>
          <tr>
            <th>CODE</th>
            <th>NAME</th>
            <th>PRICE</th>
            <th>SORT</th>
            <th>STATUS</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {products.map((p) => (
            <tr key={p.id}>
              <td className="mono">{p.code}</td>
              <td>{p.name}</td>
              <td className="mono">{money(p.price)}</td>
              <td className="mono">{p.sortOrder}</td>
              <td>
                <span className={p.active ? "admin-badge on" : "admin-badge"}>
                  {p.active ? "ACTIVE" : "HIDDEN"}
                </span>
              </td>
              <td className="admin-row-actions">
                <Link href={`/admin/${p.id}/edit`}>EDIT</Link>
                <form action={toggleActiveAction.bind(null, p.id, !p.active)}>
                  <button type="submit" className="admin-link-btn">
                    {p.active ? "HIDE" : "UNHIDE"}
                  </button>
                </form>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
