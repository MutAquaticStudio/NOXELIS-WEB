"use server";

import { revalidatePath } from "next/cache";
import { setOrderStatus, ORDER_STATUSES, type OrderStatus } from "@/lib/orders-db";
import { hasAdminAccess } from "@/lib/admin-access";

export async function setOrderStatusAction(id: string, formData: FormData) {
  if (!(await hasAdminAccess())) return;
  const status = String(formData.get("status") ?? "");
  if (!ORDER_STATUSES.includes(status as OrderStatus)) return;
  await setOrderStatus(id, status as OrderStatus);
  revalidatePath(`/admin/orders/${id}`);
  revalidatePath("/admin/orders");
}
