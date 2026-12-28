import type { Order, OrderStatus, Payment, PaymentStatus, User } from "./models";

/** A problem the user can fix, raised before anything is sent to the API. */
export class RuleError extends Error {}

/** Column sizes from the C# models, used as input limits. */
export const LIMITS = {
  name: 100, email: 100, phone: 30, address: 300, title: 150, model: 100, designation: 50,
  description: 1000, imageUrl: 500, paymentMethod: 50, transactionId: 100, stock: 1_000_000, price: 100_000_000,
} as const;

export const MANAGER = "Branch Manager";
export const LOW_STOCK = 5;
export const PAYMENT_METHODS = ["Cash on delivery", "Card", "Mobile banking", "Bank transfer"];

export const isManager = (user: User | null) =>
  user?.role === "Employee" && user.designation?.toLowerCase() === MANAGER.toLowerCase();

// Same transitions as OrderService.AllowedTransitions in the BLL.
const ORDER_STEPS: Record<OrderStatus, OrderStatus[]> = {
  Pending: ["Confirmed", "Rejected", "Cancelled"],
  Confirmed: ["Processing", "Cancelled"],
  Processing: ["Shipped"],
  Shipped: ["Delivered"],
  Delivered: [], Rejected: [], Cancelled: [],
};
export const nextOrderStatuses = (status: OrderStatus) => ORDER_STEPS[status] ?? [];

// The API accepts any payment status change, so the sensible ones are defined here.
const PAYMENT_STEPS: Record<PaymentStatus, PaymentStatus[]> = {
  Pending: ["Paid", "Failed", "Cancelled"],
  Paid: ["Refunded"],
  Failed: [], Refunded: [], Cancelled: [],
};
export const nextPaymentStatuses = (status: PaymentStatus) => PAYMENT_STEPS[status] ?? [];

export const isClosed = (order: Order) => order.status === "Cancelled" || order.status === "Rejected";
export const findPaid = (order: Order): Payment | undefined => order.payments.find((p) => p.status === "Paid");
export const canCancel = (order: Order) => order.status === "Pending" && !findPaid(order);
export const canPay = (order: Order) =>
  !isClosed(order) && !order.payments.some((p) => p.status === "Paid" || p.status === "Pending");

export function paymentSummary(order: Order): PaymentStatus | "Unpaid" {
  if (findPaid(order)) return "Paid";
  return order.payments.some((p) => p.status === "Pending") ? "Pending" : (order.payments.at(-1)?.status ?? "Unpaid");
}

/** Ids come from the address bar, so they can be anything. */
export function requireId(id: number, what: string) {
  if (!Number.isInteger(id) || id < 1) throw new RuleError(`${what} not found`);
}

export function requireQuantity(quantity: number, max: number, min = 1) {
  if (!Number.isInteger(quantity) || quantity < min) throw new RuleError(`Enter a whole number of ${min} or more.`);
  if (quantity > max) throw new RuleError(max > 0 ? `The most you can enter is ${max.toLocaleString("en")}.` : "This item is out of stock.");
}
