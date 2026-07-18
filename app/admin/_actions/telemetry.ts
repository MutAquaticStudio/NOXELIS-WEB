"use server";

import { revalidatePath } from "next/cache";
import { hasAdminAccess } from "@/lib/admin-access";
import { deleteWearLogEntry } from "@/lib/wear-log-db";

export async function deleteWearLogEntryAction(id: string) {
  if (!(await hasAdminAccess())) return;
  const productId = await deleteWearLogEntry(id);
  revalidatePath("/admin/telemetry");
  if (productId) revalidatePath(`/specimen/${productId}`);
}
