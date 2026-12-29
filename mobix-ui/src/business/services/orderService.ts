import { orderRepository, paymentRepository } from "@/data/repositories/salesRepository";
import type { Order, OrderStatus, Payment, PaymentStatus, SaleItemInput } from "../models";
import { canCancel, canPay, nextOrderStatuses, nextPaymentStatuses, requireId, requireTransactionId, RuleError } from "../rules";

export const orderService = {
  mine: () => orderRepository.mine(),
  forBranch: () => orderRepository.forBranch(),
  async get(id: number) {
    requireId(id, "Order");
    return orderRepository.get(id);
  },

  /** A walk-in sale from the employee's own branch. The API prices it and takes the stock. */
  async sellInStore(items: SaleItemInput[]) {
    if (!items.length) throw new RuleError("Add at least one item to the sale.");
    return orderRepository.inStore(items);
  },

  async cancel(order: Order) {
    if (!canCancel(order)) throw new RuleError("Only pending orders that haven't been paid can be cancelled.");
    await orderRepository.cancel(order.id);
  },

  async updateStatus(order: Order, status: OrderStatus) {
    if (!nextOrderStatuses(order.status).includes(status)) throw new RuleError(`An order can't go from ${order.status} to ${status}.`);
    await orderRepository.updateStatus(order.id, status);
  },
};

export const paymentService = {
  mine: () => paymentRepository.mine(),
  forBranch: async () => (await paymentRepository.forBranch()).sort((a, b) => b.id - a.id),

  /** Pays whatever is still unpaid; the API works out the amount. */
  async pay(orderId: number, paymentMethod: string, transactionId: string | null) {
    requireTransactionId(paymentMethod, transactionId);
    if (!canPay(await orderRepository.get(orderId))) throw new RuleError("This order is already covered by a payment, or is closed.");
    await paymentRepository.create({ orderId, paymentMethod, transactionId });
  },

  /** Money taken at the counter: recorded and marked paid in one go. */
  async receive(orderId: number, paymentMethod: string, transactionId: string | null) {
    requireTransactionId(paymentMethod, transactionId);
    const payment = await paymentRepository.create({ orderId, paymentMethod, transactionId });
    await paymentRepository.updateStatus(payment.id, "Paid");
  },

  async updateStatus(payment: Payment, status: PaymentStatus) {
    if (!nextPaymentStatuses(payment.status).includes(status)) throw new RuleError(`A payment can't go from ${payment.status} to ${status}.`);
    await paymentRepository.updateStatus(payment.id, status);
  },
};
