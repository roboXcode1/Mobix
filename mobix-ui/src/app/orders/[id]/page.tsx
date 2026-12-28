"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { formatDate, formatMoney } from "@/business/format";
import { canCancel, canPay, findPaid, LIMITS, PAYMENT_METHODS } from "@/business/rules";
import { orderService, paymentService } from "@/business/services/orderService";
import { Form } from "@/components/form";
import { Gate } from "@/components/gate";
import { useLoad } from "@/components/hooks";
import { OrderItems } from "@/components/order";
import { Card, ConfirmButton, Load, PageHeader, Status } from "@/components/ui";

function OrderDetail() {
  const id = Number(useParams<{ id: string }>().id);
  const order = useLoad(() => orderService.get(id), id);
  return (
    <>
      <Link href="/orders" className="mb-4 inline-block text-sm text-brand hover:underline">Your orders</Link>
      <Load from={order}>
        {(o) => (
          <>
            <PageHeader title={`Order #${o.id}`} note={<>Placed {formatDate(o.orderDate)} <Status value={o.status} /></>}>
              {canCancel(o) && <ConfirmButton label="Cancel order" title="Cancel this order?" message="This can't be undone." confirm="Cancel order" danger action={() => orderService.cancel(o)} success="Order cancelled" onDone={order.reload} />}
            </PageHeader>
            <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
              <OrderItems items={o.orderItems} total={o.totalAmount} />
              <div className="space-y-6">
                <Card><h2 className="font-semibold">Delivery</h2><p className="mt-2 whitespace-pre-line break-words">{o.shippingAddress}</p><p className="mt-2 text-sm text-muted">From {o.branchName}</p></Card>
                <Card>
                  <h2 className="mb-3 font-semibold">Payment</h2>
                  {o.payments.map((p) => (
                    <div key={p.id} className="mb-3 flex items-start justify-between gap-3 text-sm"><span className="min-w-0 break-words">{formatMoney(p.amount)} by {p.paymentMethod}{p.transactionId && <span className="block text-muted">Ref {p.transactionId}</span>}</span><Status value={p.status} /></div>
                  ))}
                  {canPay(o) ? (
                    <Form submit={`Submit payment of ${formatMoney(o.totalAmount)}`} success="Payment details sent" fields={[
                      { name: "method", label: "Payment method", type: "select", value: PAYMENT_METHODS[0], options: PAYMENT_METHODS.map((m) => ({ value: m, label: m })) },
                      { name: "transactionId", label: "Transaction ID", optional: true, maxLength: LIMITS.transactionId, hint: "From your bank or mobile payment." },
                    ]} onSubmit={async (v) => { await paymentService.pay(o.id, v.text("method"), v.optional("transactionId")); order.reload(); }} />
                  ) : !o.payments.length ? <p className="text-sm text-muted">This order is closed.</p>
                    : !findPaid(o) && o.payments.some((p) => p.status === "Pending") ? <p className="text-sm text-muted">The branch will confirm your payment.</p> : null}
                </Card>
              </div>
            </div>
          </>
        )}
      </Load>
    </>
  );
}
export default function OrderPage() {
  return <Gate allow="customer"><OrderDetail /></Gate>;
}
