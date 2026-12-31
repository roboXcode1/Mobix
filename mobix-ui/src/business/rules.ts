import type { Order, OrderStatus, Payment, PaymentStatus, User } from "./models";

/** A problem the user can fix, raised before anything is sent to the API. */
export class RuleError extends Error {}

/** Column sizes from the C# models, used as input limits. */
export const LIMITS = {
  name: 100, email: 100, phone: 30, address: 300, title: 150, model: 100, designation: 50,
  description: 1000, imageUrl: 500, transactionId: 100, sku: 64, color: 50, spec: 30, note: 500, saleQuantity: 1_000, stock: 1_000_000, price: 100_000_000,
} as const;

export const MANAGER = "Branch Manager";
export const LOW_STOCK = 5;
export type StockLevel = "in" | "low" | "out";
export const stockLevel = (quantity: number): StockLevel => (quantity <= 0 ? "out" : quantity <= LOW_STOCK ? "low" : "in");

/** Same limits as ProductImageService in the BLL, which has the final say. */
export const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_IMAGE_MB = 5;
export const IMAGE_HINT = `JPG, PNG or WebP, up to ${MAX_IMAGE_MB} MB.`;
export function imageProblem(file: File) {
  if (!IMAGE_TYPES.includes(file.type)) return "Choose a JPG, PNG or WebP image.";
  if (file.size > MAX_IMAGE_MB * 1024 * 1024) return `This image is ${(file.size / 1024 / 1024).toFixed(1)} MB. The limit is ${MAX_IMAGE_MB} MB.`;
  return file.size ? "" : "This file is empty.";
}
export const isUploadedImage = (url: string) => url.startsWith("/api/uploads/");
export const isImageAddress = (url: string) => isUploadedImage(url) || /^https?:\/\//i.test(url);

// The names are the API's; the labels are for people.
export const PAYMENT_METHODS = [
  { value: "Cash", label: "Cash on delivery" },
  { value: "Card", label: "Card" },
  { value: "MobileBanking", label: "Mobile banking" },
  { value: "BankTransfer", label: "Bank transfer" },
];
export const paymentMethodLabel = (method: string) =>
  method === "Cash" ? "Cash" : (PAYMENT_METHODS.find((m) => m.value === method)?.label ?? method);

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
/** Only managers can close an order; sales employees move it forward. */
export const nextOrderStatuses = (status: OrderStatus, manager: boolean) =>
  (ORDER_STEPS[status] ?? []).filter((next) => manager || (next !== "Rejected" && next !== "Cancelled"));

// Same transitions as PaymentService.AllowedTransitions in the BLL.
const PAYMENT_STEPS: Record<PaymentStatus, PaymentStatus[]> = {
  Pending: ["Paid", "Failed", "Cancelled"],
  Paid: ["Refunded"],
  Failed: [], Refunded: [], Cancelled: [],
};
/** Sales employees can only mark a payment paid. */
export const nextPaymentStatuses = (status: PaymentStatus, manager: boolean) =>
  (PAYMENT_STEPS[status] ?? []).filter((next) => manager || next === "Paid");

export const isClosed = (order: Order) => order.status === "Cancelled" || order.status === "Rejected";
export const findPaid = (order: Order): Payment | undefined => order.payments.find((p) => p.status === "Paid");
export const canCancel = (order: Order) => order.status === "Pending" && !findPaid(order);
const totalOf = (order: Order, ...statuses: PaymentStatus[]) =>
  order.payments.filter((p) => statuses.includes(p.status)).reduce((sum, p) => sum + p.amount, 0);
// Worked out in cents, so that 0.1 + 0.2 leaves nothing over.
const shortfall = (order: Order, paid: number) => Math.max(0, Math.round((order.totalAmount - paid) * 100)) / 100;

/** What is still to pay. A refund after delivery settles that amount, as in PaymentService in the BLL. */
export const amountDue = (order: Order) =>
  shortfall(order, order.status === "Delivered" ? totalOf(order, "Pending", "Paid", "Refunded") : totalOf(order, "Pending", "Paid"));
export const canPay = (order: Order) => !isClosed(order) && amountDue(order) > 0;

export function paymentSummary(order: Order): PaymentStatus | "Unpaid" | "Part paid" {
  if (findPaid(order) && shortfall(order, totalOf(order, "Paid")) === 0) return "Paid";
  if (order.payments.some((p) => p.status === "Pending")) return "Pending";
  if (findPaid(order)) return "Part paid";
  return order.payments.at(-1)?.status ?? "Unpaid";
}

export function requireTransactionId(method: string, transactionId: string | null) {
  if (method !== "Cash" && !transactionId) throw new RuleError("Enter the transaction ID. Only cash payments can leave it blank.");
}

/** What a sale adds up to, in whole paisa. */
export const saleTotal = (lines: { price: number; quantity: number }[]) => Math.round(lines.reduce((sum, l) => sum + l.price * l.quantity, 0) * 100) / 100;

/** Ids come from the address bar, so they can be anything. */
export function requireId(id: number, what: string) {
  if (!Number.isInteger(id) || id < 1) throw new RuleError(`${what} not found`);
}

export function requireQuantity(quantity: number, max: number, min = 1) {
  if (!Number.isInteger(quantity) || quantity < min) throw new RuleError(`Enter a whole number of ${min} or more.`);
  if (quantity > max) throw new RuleError(max > 0 ? `The most you can enter is ${max.toLocaleString("en")}.` : "This item is out of stock.");
}
