"use server";

import { redirect } from "next/navigation";
import {
  ORDER_STATUSES,
  transitionOrderStatus,
  type OrderStatus,
} from "@/lib/orders-db";

const ALLOWED_TRANSITIONS: Record<OrderStatus, readonly OrderStatus[]> = {
  PENDING: ["PAID", "CANCELLED"],
  PAID: ["SHIPPED", "CANCELLED"],
  SHIPPED: [],
  CANCELLED: [],
};

function isOrderStatus(value: string): value is OrderStatus {
  return (ORDER_STATUSES as readonly string[]).includes(value);
}

export async function transitionOrderStatusAction(
  id: string,
  from: OrderStatus,
  to: OrderStatus
) {
  if (
    !/^NX-[\w-]+$/.test(id) ||
    !isOrderStatus(from) ||
    !isOrderStatus(to) ||
    !ALLOWED_TRANSITIONS[from].includes(to)
  )
    redirect("/admin/orders?error=INVALID_ORDER_TRANSITION");

  const updated = await transitionOrderStatus(id, from, to);
  if (!updated) redirect("/admin/orders?error=ORDER_STATUS_CHANGED_BY_ANOTHER_SESSION");

  redirect(`/admin/orders?notice=ORDER_MARKED_${to}`);
}
