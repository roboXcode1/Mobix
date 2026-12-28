"use client";
import { formatDate, formatMoney } from "@/business/format";
import type { LineItem, Order } from "@/business/models";
import { paymentSummary } from "@/business/rules";
import { Status, TableCard } from "./ui";

export function OrderItems({ items, total }: { items: LineItem[]; total: number }) {
  return (
    <TableCard>
      <thead><tr><th>Phone</th><th className="num">Price</th><th className="num">Qty</th><th className="num">Subtotal</th></tr></thead>
      <tbody>
        {items.map((i) => (
          <tr key={i.id}>
            <td>{i.productName} <span className="text-muted">{i.productModel}</span></td>
            <td className="num">{formatMoney(i.unitPrice)}</td><td className="num">{i.quantity}</td><td className="num">{formatMoney(i.subtotal)}</td>
          </tr>
        ))}
        <tr><td colSpan={3} className="font-medium">Total</td><td className="num font-semibold">{formatMoney(total)}</td></tr>
      </tbody>
    </TableCard>
  );
}

export function OrderTable({ orders, showCustomer, action }: { orders: Order[]; showCustomer?: boolean; action: (order: Order) => React.ReactNode }) {
  return (
    <TableCard>
      <thead><tr><th>Order</th><th>Placed</th><th>{showCustomer ? "Customer" : "Branch"}</th><th>Status</th><th>Payment</th><th className="num">Total</th><th><span className="sr-only">Actions</span></th></tr></thead>
      <tbody>
        {orders.map((o) => (
          <tr key={o.id}>
            <td className="font-medium">#{o.id}</td><td>{formatDate(o.orderDate)}</td><td>{showCustomer ? o.customerName : o.branchName}</td>
            <td><Status value={o.status} /></td><td><Status value={paymentSummary(o)} /></td><td className="num">{formatMoney(o.totalAmount)}</td>
            <td className="text-right">{action(o)}</td>
          </tr>
        ))}
      </tbody>
    </TableCard>
  );
}
