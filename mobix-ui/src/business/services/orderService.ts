import { orderRepository, paymentRepository, refundRequestRepository } from "@/data/repositories/salesRepository";
import type { InStoreSaleInput, Order, OrderStatus, Payment, PaymentStatus, RefundRequest, SalesPeriod, Stock } from "../models";
import { dayOf } from "../format";
import { canCancel, canPay, isClosed, requireId, requireTransactionId, RuleError } from "../rules";
import { searchStock } from "./stockService";

export const orderService = {
  mine: () => orderRepository.mine(),
  forBranch: () => orderRepository.forBranch(),
  async get(id: number) {
    requireId(id, "Order");
    return orderRepository.get(id);
  },

  /** The signed-in employee's own counter sales. */
  mySales: (period: SalesPeriod) => orderRepository.mySales(period),

  /** A counter sale from the employee's own branch, saved together with its payment. The API prices it and checks the stock again. */
  async sellInStore(sale: InStoreSaleInput) {
    if (!sale.items.length) throw new RuleError("Add at least one product to the sale.");
    requireTransactionId(sale.paymentMethod, sale.transactionId);
    return orderRepository.inStore(sale);
  },

  async cancel(order: Order) {
    if (!canCancel(order)) throw new RuleError("Only pending orders that haven't been paid can be cancelled.");
    await orderRepository.cancel(order.id);
  },

  async updateStatus(order: Order, status: OrderStatus) {
    await orderRepository.updateStatus(order.id, status);
  },
};

export const paymentService = {
  mine: () => paymentRepository.mine(),
  forBranch: async () => (await paymentRepository.forBranch()).sort((a, b) => b.id - a.id),

  /** Pays whatever is still unpaid; the API works out the amount. */
  async pay(orderId: number, paymentMethod: string, transactionId: string | null) {
    requireTransactionId(paymentMethod, transactionId);
    if (!canPay(await orderRepository.get(orderId))) throw new RuleError("This order has nothing left to pay, or is closed.");
    await paymentRepository.create({ orderId, paymentMethod, transactionId });
  },

  async updateStatus(payment: Payment, status: PaymentStatus) {
    await paymentRepository.updateStatus(payment.id, status);
  },
};

export const refundService = {
  /** Null when they can't be loaded, so that payments can still be shown. */
  forBranch: (): Promise<RefundRequest[] | null> => refundRequestRepository.forBranch().catch(() => null),
  request: (payment: Payment, reason: string) => refundRequestRepository.create(payment.id, reason),
  approve: (request: RefundRequest, note: string | null) => refundRequestRepository.approve(request.id, note),
  reject: (request: RefundRequest, note: string) => refundRequestRepository.reject(request.id, note),
};

/** What the branch can sell now, matched by name, model, SKU or version. */
export const sellable = (stocks: Stock[], search: string) => searchStock(stocks.filter((s) => s.quantity > 0 && s.isActive !== false), search);

/** `show` is "open", "all" or one status. The days are "2026-12-31", both included. */
export interface OrderQuery { show: string; search: string; from: string; to: string }

const isOpen = (order: Order) => !isClosed(order) && order.status !== "Delivered";
/** An order number has to match exactly. Names match in part, and so do phone numbers from four digits on. */
const findsOrder = (order: Order, word: string) =>
  String(order.id) === word.replace(/^#/, "") ||
  (order.customerName ?? "Walk-in customer").toLowerCase().includes(word) ||
  (word.length >= 4 && !!order.customerPhone?.includes(word));

export function queryOrders(orders: Order[], { show, search, from, to }: OrderQuery) {
  const words = search.toLowerCase().split(/\s+/).filter(Boolean);
  return orders.filter((o) => {
    if (show === "open" ? !isOpen(o) : show !== "all" && o.status !== show) return false;
    const day = dayOf(o.orderDate);
    return (!from || day >= from) && (!to || day <= to) && words.every((w) => findsOrder(o, w));
  });
}
