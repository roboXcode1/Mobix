"use client";
import { formatDate, formatMoney, soldBy, variantLabel } from "@/business/format";
import type { Branch, Order } from "@/business/models";
import { paymentMethodLabel } from "@/business/rules";

/** A sales receipt. Everything around it is hidden when the page is printed. */
export function Receipt({ order, branch }: { order: Order; branch?: Branch }) {
  const line = "flex justify-between gap-4";
  return (
    <article aria-label={`Receipt for sale ${order.id}`} className="mx-auto w-full max-w-md rounded-2xl border border-line bg-surface p-6 text-sm shadow-card print:max-w-none print:rounded-none print:border-0 print:p-0 print:shadow-none">
      <div className="border-b border-dashed border-line pb-4 text-center">
        <h2 className="text-xl font-bold text-navy">Mobix</h2>
        <p className="font-medium">{order.branchName}</p>
        {branch && <p className="text-muted">{branch.address}<br />{branch.phone}</p>}
      </div>
      <dl className="space-y-1 border-b border-dashed border-line py-4">
        <div className={line}><dt className="text-muted">Receipt</dt><dd>#{order.id}</dd></div>
        <div className={line}><dt className="text-muted">Date</dt><dd>{formatDate(order.orderDate)}</dd></div>
        <div className={line}><dt className="text-muted">Sold by</dt><dd className="min-w-0 break-words">{soldBy(order)}</dd></div>
        {order.customerName && <div className={line}><dt className="text-muted">Customer</dt><dd className="min-w-0 break-words">{order.customerName}</dd></div>}
        {order.customerPhone && <div className={line}><dt className="text-muted">Phone</dt><dd>{order.customerPhone}</dd></div>}
      </dl>
      <ul className="space-y-3 border-b border-dashed border-line py-4">
        {order.orderItems.map((i) => (
          <li key={i.id} className={`${line} break-inside-avoid`}>
            <div className="min-w-0 break-words"><p className="font-medium">{i.productName}</p><p className="text-muted">{variantLabel(i)}</p><p className="text-muted tabular-nums">{i.quantity} × {formatMoney(i.unitPrice)}</p></div>
            <p className="font-medium tabular-nums">{formatMoney(i.subtotal)}</p>
          </li>
        ))}
      </ul>
      <div className="space-y-1 pt-4">
        <p className={`${line} text-lg font-bold text-navy`}><span>Total</span><span className="tabular-nums">{formatMoney(order.totalAmount)}</span></p>
        {order.payments.map((p) => (
          <p key={p.id} className={line}><span className="min-w-0 break-all text-muted">{p.status} by {paymentMethodLabel(p.paymentMethod).toLowerCase()}{p.transactionId && `, ${p.transactionId}`}</span><span className="tabular-nums">{formatMoney(p.amount)}</span></p>
        ))}
      </div>
      <p className="pt-6 text-center text-muted">Thank you for shopping at Mobix.</p>
    </article>
  );
}
