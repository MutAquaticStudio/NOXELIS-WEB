import Link from "next/link";

export const metadata = { title: "ADMIN — NØXELIS" };

/* Plain utility screen — no OlfactiveSystem canvas, no boot sequence,
   no public nav/footer. Gated by Cloudflare Access at /admin* — see
   README for the one-time dashboard setup. */
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="admin-body">
      <div className="admin-topbar">
        <span className="brand">NØXELIS // ADMIN</span>
        <Link href="/">← BACK TO SITE</Link>
      </div>
      {children}
    </div>
  );
}
