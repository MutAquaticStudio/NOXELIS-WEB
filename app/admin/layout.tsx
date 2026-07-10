import { AdminNav } from "./_components/AdminNav";
import { hasAdminAccess } from "@/lib/admin-access";

export const metadata = { title: "ADMIN — NØXELIS" };

/* Plain utility screen — no OlfactiveSystem canvas, no boot sequence,
   no public nav/footer. Gated by Cloudflare Access at /admin* (edge)
   plus a hasAdminAccess() JWT check here as defence-in-depth — see
   lib/admin-access.ts and the README. */
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  if (!(await hasAdminAccess())) {
    return (
      <div className="admin-body">
        <div className="admin-topbar">
          <span className="brand">NØXELIS // ADMIN</span>
        </div>
        <div className="admin-page">
          <p className="admin-empty">FORBIDDEN — NØXELIS ACCESS REQUIRED</p>
        </div>
      </div>
    );
  }

  return (
    <div className="admin-body">
      <div className="admin-topbar">
        <span className="brand">NØXELIS // ADMIN</span>
        <AdminNav />
      </div>
      {children}
    </div>
  );
}
