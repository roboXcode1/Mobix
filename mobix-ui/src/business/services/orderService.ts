import { orderRepository, paymentRepository } from "@/data/repositories/salesRepository";
import type { Order, OrderStatus, Payment, PaymentStatus } from "../models";
import { canCancel, canPay, nextOrderStatuses, nextPaymentStatuses, requireId, RuleError } from "../rules";

export const orderService = {
  mine: () => orderRepository.mine(),
  forBranch: () => orderRepository.forBranch(),
  async get(id: number) {
    requireId(id, "Order");
    return orderRepository.get(id);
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

  /** Re-reads the order first: the API itself would accept a second payment. */
  async pay(orderId: number, paymentMethod: string, transactionId: string | null) {
    if (!canPay(await orderRepository.get(orderId))) throw new RuleError("This order already has a payment, or is closed.");
    await paymentRepository.create({ orderId, paymentMethod, transactionId });
  },

  async updateStatus(payment: Payment, status: PaymentStatus) {
    if (!nextPaymentStatuses(payment.status).includes(status)) throw new RuleError(`A payment can't go from ${payment.status} to ${status}.`);
    await paymentRepository.updateStatus(payment.id, status);
  },
};
