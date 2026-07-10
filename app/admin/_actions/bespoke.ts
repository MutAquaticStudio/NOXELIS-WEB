"use server";

import { revalidatePath } from "next/cache";
import { setBespokeStatus, BESPOKE_STATUSES, type BespokeStatus } from "@/lib/bespoke-db";
import { hasAdminAccess } from "@/lib/admin-access";

export async function setBespokeStatusAction(id: string, formData: FormData) {
  if (!(await hasAdminAccess())) return;
  const status = String(formData.get("status") ?? "");
  if (!BESPOKE_STATUSES.includes(status as BespokeStatus)) return;
  await setBespokeStatus(id, status as BespokeStatus);
  revalidatePath(`/admin/bespoke/${id}`);
  revalidatePath("/admin/bespoke");
}
