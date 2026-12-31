"use client";
import { CreditCard, Truck } from "lucide-react";
import { useParams } from "next/navigation";
import { formatDate, formatMoney, paidDate } from "@/business/format";
import { amountDue, canCancel, canPay, isClosed, LIMITS, PAYMENT_METHODS, paymentMethodLabel } from "@/business/rules";
import { orderService, paymentService } from "@/business/services/orderService";
import { Form } from "@/components/form";
import { Gate } from "@/components/gate";
import { useLoad } from "@/components/hooks";
import { OrderItems } from "@/components/order";
import { Breadcrumbs, Card, CardTitle, ConfirmButton, Load, PageHeader, Status } from "@/components/ui";

function OrderDetail() {
  const id = Number(useParams<{ id: string }>().id);
  const order = useLoad(() => orderService.get(id), id);
  return (
    <>
      <Breadcrumbs href="/orders" parent="Your orders" current={`Order #${id}`} />
      <Load from={order}>
        {(o) => (
          <>
            <PageHeader title={`Order #${o.id}`} note={<>Placed {formatDate(o.orderDate)} <Status value={o.status} /></>}>
              {canCancel(o) && <ConfirmButton label="Cancel order" title="Cancel this order?" message="This can't be undone." confirm="Cancel order" danger action={() => orderService.cancel(o)} success="Order cancelled" onDone={order.reload} />}
            </PageHeader>
            <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
              <OrderItems items={o.orderItems} total={o.totalAmount} />
              <div className="space-y-6">
                <Card><CardTitle icon={Truck}>Delivery</CardTitle><p className="whitespace-pre-line break-words">{o.shippingAddress ?? "Collected in store"}</p><p className="mt-2 text-sm text-muted">From {o.branchName}</p></Card>
                <Card>
                  <CardTitle icon={CreditCard}>Payment</CardTitle>
                  {o.payments.map((p) => (
                    <div key={p.id} className="mb-3 flex items-start justify-between gap-3 text-sm"><span className="min-w-0 break-words">{formatMoney(p.amount)} by {paymentMethodLabel(p.paymentMethod)}{p.transactionId && <span className="block text-muted">Ref {p.transactionId}</span>}{(p.paidAt || p.status === "Paid") && <span className="block text-muted">{p.paidAt ? "Paid " : ""}{paidDate(p)}</span>}</span><Status value={p.status} /></div>
                  ))}
                  {canPay(o) ? (
                    <Form submit={`Submit payment of ${formatMoney(amountDue(o))}`} success="Payment details sent" fields={[
                      { name: "method", label: "Payment method", type: "select", value: PAYMENT_METHODS[0].value, options: PAYMENT_METHODS },
                      { name: "transactionId", label: "Transaction ID", optional: true, maxLength: LIMITS.transactionId, hint: "From your bank or mobile payment. Needed unless you pay cash." },
                    ]} onSubmit={async (v) => { await paymentService.pay(o.id, v.text("method"), v.optional("transactionId")); order.reload(); }} />
                  ) : isClosed(o) ? (!o.payments.length && <p className="text-sm text-muted">This order is closed.</p>)
                    : o.payments.some((p) => p.status === "Pending") ? <p className="text-sm text-muted">The branch will confirm your payment.</p> : null}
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
