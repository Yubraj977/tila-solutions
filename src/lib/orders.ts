import { formatMoney } from "./money";

export type OrderStatus = "pending" | "paid" | "rejected" | "cancelled";

export type Order = {
  id: string;
  student_id: string;
  course_id: string;
  amount_cents: number;
  currency: string;
  status: OrderStatus;
  method: string;
  reference: string | null;
  admin_note: string | null;
  created_at: string;
  reviewed_at: string | null;
};

export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  pending: "Waiting for Tila to confirm",
  paid: "Paid",
  rejected: "Not confirmed",
  cancelled: "Withdrawn",
};

export function formatAmount(cents: number, currency: string) {
  return formatMoney(cents, currency);
}

export function formatDate(iso: string) {
  return new Intl.DateTimeFormat("en-US", { day: "numeric", month: "short", year: "numeric" }).format(new Date(iso));
}
