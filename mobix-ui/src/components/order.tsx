"use client";
import { formatDate, formatMoney, variantLabel } from "@/business/format";
import type { LineItem, Order } from "@/business/models";
import { paymentSummary } from "@/business/rules";
import { ProductImage } from "./product";
import { Status, TableCard } from "./ui";
import { useProductsById } from "./useProducts";

export function OrderItems({ items, total }: { items: LineItem[]; total: number }) {
  const products = useProductsById();
  return (
    <TableCard>
      <thead><tr><th>Product</th><th className="num">Price</th><th className="num">Qty</th><th className="num">Subtotal</th></tr></thead>
      <tbody>
        {items.map((i) => (
          <tr key={i.id}>
            <td><div className="flex items-center gap-3">{products[i.productId] && <ProductImage product={products[i.productId]!} compact className="size-14 rounded-lg border border-line" />}<span>{i.productName} <span className="block text-muted">{i.productModel}</span><span className="block text-muted">{variantLabel(i)}</span></span></div></td>
            <td className="num">{formatMoney(i.unitPrice)}</td><td className="num">{i.quantity}</td><td className="num">{formatMoney(i.subtotal)}</td>
          </tr>
        ))}
        <tr><td colSpan={3} className="font-semibold">Total</td><td className="num text-base font-bold text-navy">{formatMoney(total)}</td></tr>
      </tbody>
    </TableCard>
  );
}

export function OrderTable({ orders, showCustomer, action }: { orders: Order[]; showCustomer?: boolean; action: (order: Order) => React.ReactNode }) {
  return (
    <div className="[&_td]:!px-3.5 [&_th]:!px-3.5">
    <TableCard>
      <thead><tr><th>Order</th><th>Placed</th><th>{showCustomer ? "Customer" : "Branch"}</th><th>Status</th><th>Payment</th><th className="num">Total</th><th><span className="sr-only">Actions</span></th></tr></thead>
      <tbody>
        {orders.map((o) => (
          <tr key={o.id}>
            <td className="font-bold text-navy">#{o.id}</td><td>{formatDate(o.orderDate)}</td><td><div className="w-max max-w-40 break-words whitespace-normal">{showCustomer ? (o.customerName ?? "Walk-in customer") : o.branchName}</div></td>
            <td><Status value={o.status} /></td><td><Status value={paymentSummary(o)} /></td><td className="num">{formatMoney(o.totalAmount)}</td>
            <td className="text-right">{action(o)}</td>
          </tr>
        ))}
      </tbody>
    </TableCard>
    </div>
  );
}
