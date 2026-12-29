import { http } from "../http";
import type { Cart, Order, OrderStatus, Payment, PaymentInput, PaymentStatus, SaleItemInput } from "../types";

export const cartRepository = {
  get: () => http.get<Cart>("/Cart"),
  addItem: (productVariantId: number, quantity: number) => http.post<Cart>("/Cart/items", { productVariantId, quantity }),
  updateItem: (itemId: number, quantity: number) => http.patch(`/Cart/items/${itemId}`, { quantity }),
  removeItem: (itemId: number) => http.delete(`/Cart/items/${itemId}`),
  clear: () => http.delete("/Cart/clear"),
};

export const orderRepository = {
  checkout: (branchId: number, shippingAddress: string) => http.post<Order>("/Order/checkout", { branchId, shippingAddress }),
  inStore: (items: SaleItemInput[]) => http.post<Order>("/Order/in-store", { items }),
  mine: () => http.get<Order[]>("/Order/my-orders"),
  forBranch: () => http.get<Order[]>("/Order/branch-orders"),
  get: (id: number) => http.get<Order>(`/Order/${id}`),
  updateStatus: (id: number, status: OrderStatus) => http.patch(`/Order/${id}/status`, { status }),
  cancel: (id: number) => http.patch(`/Order/${id}/cancel`),
};

export const paymentRepository = {
  create: (input: PaymentInput) => http.post<Payment>("/Payment", input),
  mine: () => http.get<Payment[]>("/Payment/my-payments"),
  forBranch: () => http.get<Payment[]>("/Payment/branch-payments"),
  updateStatus: (id: number, status: PaymentStatus) => http.patch(`/Payment/${id}/status`, { status }),
};
