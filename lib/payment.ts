/* Payment methods shown at checkout. VNPay/MoMo slots are reserved
   — enabling them needs NOX's merchant credentials (gateway wiring
   lands in a later step). */

export type PaymentMethod = "BANK_TRANSFER" | "COD";

export const PAYMENT_OPTIONS: {
  id: PaymentMethod | "GATEWAY_SOON";
  label: string;
  enabled: boolean;
}[] = [
  { id: "BANK_TRANSFER", label: "BANK TRANSFER", enabled: true },
  { id: "COD", label: "COD — ON DELIVERY", enabled: true },
  { id: "GATEWAY_SOON", label: "VNPAY / MOMO — SOON", enabled: false },
];

/* TODO(NOX): thay thông tin tài khoản thật trước khi lên production —
   placeholder được hiển thị nguyên văn trên màn hình xác nhận. */
export const BANK_TRANSFER_DETAILS = {
  bank: "— BANK NAME PENDING —",
  account: "— ACCOUNT NO PENDING —",
  holder: "— HOLDER PENDING —",
  memo: (orderId: string) => `NOXELIS ${orderId}`,
};

export const COD_NOTE =
  "PAY THE COURIER ON DELIVERY. DISPATCH WITHIN 48H — WE WILL CONFIRM BY EMAIL BEFORE SHIPPING.";
