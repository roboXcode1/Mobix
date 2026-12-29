"use client";
import { CreditCard, ShoppingBag } from "lucide-react";
import { useEffect, useState } from "react";
import { formatMoney, variantLabel } from "@/business/format";
import type { Order, Stock } from "@/business/models";
import { amountDue, canPay, LIMITS, PAYMENT_METHODS, paymentMethodLabel, paymentSummary, requireQuantity, requireTransactionId } from "@/business/rules";
import { orderService, paymentService } from "@/business/services/orderService";
import { stockService } from "@/business/services/stockService";
import { Form, type FieldSpec, type Values } from "@/components/form";
import { useLoad } from "@/components/hooks";
import { OrderItems } from "@/components/order";
import { Button, Card, CardTitle, Empty, LinkButton, Load, PageHeader, Status, TableCard } from "@/components/ui";

interface Line { stock: Stock; quantity: number }
interface Sold { order: Order; problem?: string }

const paymentFields: FieldSpec[] = [
  { name: "method", label: "Paid by", type: "select", value: PAYMENT_METHODS[0].value, options: PAYMENT_METHODS.map((m) => ({ value: m.value, label: paymentMethodLabel(m.value) })) },
  { name: "transactionId", label: "Transaction ID", optional: true, maxLength: LIMITS.transactionId, hint: "Needed unless the customer pays cash." },
];
const readPayment = (v: Values) => [v.text("method"), v.optional("transactionId")] as const;

/** Takes the payment for a saved sale. A sale that was saved stays saved, whatever happens to the payment. */
async function takePayment(order: Order, method: string, transactionId: string | null): Promise<Sold> {
  let problem: string | undefined;
  try {
    await paymentService.receive(order.id, method, transactionId);
  } catch (error) {
    problem = error instanceof Error ? error.message : "The payment couldn't be recorded.";
  }
  // Read the order again to show what was really saved.
  return { order: await orderService.get(order.id).catch(() => order), problem };
}

function Receipt({ sold, onPaid, onNew }: { sold: Sold; onPaid: (sold: Sold) => void; onNew: () => void }) {
  const { order, problem } = sold;
  // The form was further down the page than the heading of the receipt.
  // Braces matter: scrollTo returns a promise in some browsers, and React would call it as a cleanup.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);
  return (
    <>
      <PageHeader title={`Sale #${order.id} recorded`} note={<>Payment <Status value={paymentSummary(order)} /></>}>
        <Button onClick={onNew}>New sale</Button>
      </PageHeader>
      {problem && <p role="alert" className="mb-4 rounded-xl bg-danger-tint px-3.5 py-2.5 text-sm font-medium text-danger">The sale is saved, but the payment isn&apos;t complete: {problem}</p>}
      <div className="space-y-6">
        <OrderItems items={order.orderItems} total={order.totalAmount} />
        {canPay(order) ? (
          <Card className="max-w-md">
            <CardTitle icon={CreditCard}>Record the payment of {formatMoney(amountDue(order))}</CardTitle>
            <Form submit="Record payment" fields={paymentFields} onSubmit={async (v) => onPaid(await takePayment(order, ...readPayment(v)))} />
          </Card>
        ) : order.payments.some((p) => p.status === "Pending") && (
          <LinkButton href="/staff/payments" variant="secondary">Mark it paid on the Payments page</LinkButton>
        )}
      </div>
    </>
  );
}

export default function InStoreSalePage() {
  const [lines, setLines] = useState<Line[]>([]);
  const [sold, setSold] = useState<Sold | null>(null);
  const stocks = useLoad(() => stockService.myBranch());

  if (sold) return <Receipt sold={sold} onPaid={setSold} onNew={() => { setSold(null); stocks.reload(); }} />;

  // Only for the screen: the API works out the real prices and total.
  const total = lines.reduce((sum, l) => sum + l.stock.price * l.quantity, 0);
  return (
    <>
      <PageHeader title="In-store sale" note="For a customer buying at the counter. A recorded sale can't be cancelled." />
      <Load from={stocks}>
        {(list) => {
          const available = list.filter((s) => s.quantity > 0);
          if (!available.length) return <Empty title="Your branch has nothing to sell"><LinkButton href="/staff/stock" className="mt-2">Add stock</LinkButton></Empty>;
          return (
            <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
              <div className="min-w-0 space-y-6">
                <Card>
                  <Form submit="Add to sale" resetOnDone fields={[
                    { name: "variantId", label: "Phone and version", type: "select", options: available.map((s) => ({ value: s.productVariantId, label: `${s.productName}: ${variantLabel(s)} (${formatMoney(s.price)}, ${s.quantity} in stock)` })) },
                    { name: "quantity", label: "Quantity", type: "number", value: 1, min: 1 },
                  ]} onSubmit={async (v) => {
                    const stock = available.find((s) => s.productVariantId === v.number("variantId"));
                    if (!stock) return;
                    const already = lines.find((l) => l.stock.productVariantId === stock.productVariantId)?.quantity ?? 0;
                    requireQuantity(v.number("quantity"), stock.quantity - already);
                    const line = { stock, quantity: already + v.number("quantity") };
                    setLines(already ? lines.map((l) => (l.stock.productVariantId === stock.productVariantId ? line : l)) : [...lines, line]);
                  }} />
                </Card>
                {lines.length > 0 && (
                  <TableCard>
                    <thead><tr><th>Phone</th><th className="num">Price</th><th className="num">Qty</th><th className="num">Subtotal</th><th><span className="sr-only">Actions</span></th></tr></thead>
                    <tbody>
                      {lines.map((l) => (
                        <tr key={l.stock.productVariantId}>
                          <td>{l.stock.productName}<span className="block text-muted">{variantLabel(l.stock)}</span></td>
                          <td className="num">{formatMoney(l.stock.price)}</td><td className="num">{l.quantity}</td><td className="num">{formatMoney(l.stock.price * l.quantity)}</td>
                          <td className="text-right"><Button variant="quiet" aria-label={`Remove ${l.stock.productName}, ${variantLabel(l.stock)}`} onClick={() => setLines(lines.filter((other) => other !== l))}>Remove</Button></td>
                        </tr>
                      ))}
                    </tbody>
                  </TableCard>
                )}
              </div>
              <Card>
                <h2 className="mb-5 flex flex-wrap justify-between gap-2 border-b border-line pb-4 text-xl font-bold text-navy"><span>Total</span><span className="tabular-nums">{formatMoney(total)}</span></h2>
                {lines.length ? (
                  <Form submit="Record sale and payment" success="Sale recorded" fields={paymentFields} onSubmit={async (v) => {
                    const [method, transactionId] = readPayment(v);
                    // Checked before the sale is saved, because a saved sale can't be taken back.
                    requireTransactionId(method, transactionId);
                    const order = await orderService.sellInStore(lines.map((l) => ({ productVariantId: l.stock.productVariantId, quantity: l.quantity })));
                    setLines([]);
                    setSold(await takePayment(order, method, transactionId));
                  }} />
                ) : <p className="flex items-center gap-2 text-sm text-muted"><ShoppingBag className="size-4" aria-hidden="true" />Add a phone to start the sale.</p>}
              </Card>
            </div>
          );
        }}
      </Load>
    </>
  );
}
