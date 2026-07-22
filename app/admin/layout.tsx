import Link from "next/link";

export const metadata = { title: "ADMIN — NØXELIS" };

/* Plain utility screen - no OlfactiveSystem canvas, no boot sequence,
   no public nav/footer. Cloudflare Access protects /admin* at the edge. */
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="admin-body">
      <div className="admin-topbar">
        <span className="brand">NØXELIS // ADMIN</span>
        <nav className="admin-nav" aria-label="Admin navigation">
          <Link href="/admin">PRODUCTS</Link>
          <Link href="/admin/orders">ORDERS</Link>
          <Link href="/admin/bespoke">BESPOKE</Link>
          <Link href="/">← BACK TO SITE</Link>
        </nav>
      </div>
      {children}
    </div>
  );
}
