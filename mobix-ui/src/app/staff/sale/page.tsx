"use client";
import { LoaderCircle, Minus, Plus, Printer, Search, ShoppingBag, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { errorMessage } from "@/business/errors";
import { formatMoney, variantLabel } from "@/business/format";
import type { Order, Stock } from "@/business/models";
import { isManager, LIMITS, PAYMENT_METHODS, paymentMethodLabel, requireTransactionId, RuleError, saleTotal } from "@/business/rules";
import { orderService, sellable } from "@/business/services/orderService";
import { branchService } from "@/business/services/organisationService";
import { stockService } from "@/business/services/stockService";
import { Form, type FieldSpec } from "@/components/form";
import { useLoad } from "@/components/hooks";
import { Receipt } from "@/components/receipt";
import { useSession } from "@/components/session";
import { Button, Card, Dialog, Empty, Input, LinkButton, Load, PageHeader } from "@/components/ui";

/** Quantities by version id. Prices and stock always come from the latest branch stock. */
type Quantities = Record<number, number>;
interface Checkout { customerName: string | null; customerPhone: string | null; paymentMethod: string; transactionId: string | null }

const SHOWN = 8;
const CASH = "Cash";
const checkoutFields = (method: string): FieldSpec[] => [
  { name: "customerName", label: "Customer name", optional: true, maxLength: LIMITS.name, autoComplete: "off" },
  { name: "customerPhone", label: "Customer phone", type: "tel", optional: true, maxLength: LIMITS.phone, autoComplete: "off" },
  { name: "method", label: "Paid by", type: "select", value: CASH, options: PAYMENT_METHODS.map((m) => ({ value: m.value, label: paymentMethodLabel(m.value) })) },
  ...(method === CASH ? [] : [{ name: "transactionId", label: "Transaction ID", maxLength: LIMITS.transactionId, autoComplete: "off" }]),
];
const lineName = (s: Stock) => `${s.productName}, ${variantLabel(s)}`;

function ProductPicker({ stocks, chosen, onAdd }: { stocks: Stock[]; chosen: Quantities; onAdd: (stock: Stock) => void }) {
  const [search, setSearch] = useState("");
  const found = sellable(stocks, search);
  return (
    <Card>
      <label htmlFor="sale-product" className="mb-1.5 block text-sm font-semibold">Product</label>
      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted" aria-hidden="true" />
        <Input id="sale-product" type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by name, model, SKU or color" autoComplete="off" className="!pl-10" />
      </div>
      <p role="status" className="mt-2 text-sm text-muted">{!found.length ? "No product in stock matches." : found.length > SHOWN ? `Showing ${SHOWN} of ${found.length}. Search to narrow the list.` : `${found.length} in stock`}</p>
      <ul className="mt-2 divide-y divide-line">
        {found.slice(0, SHOWN).map((s) => {
          const full = (chosen[s.productVariantId] ?? 0) >= Math.min(s.quantity, LIMITS.saleQuantity);
          return (
            <li key={s.productVariantId} className="flex items-center gap-3 py-3 text-sm">
              <div className="min-w-0 flex-1 break-words">
                <p className="font-medium">{s.productName}</p>
                <p className="text-muted">{variantLabel(s)}</p>
                <p className="text-xs text-muted">SKU {s.sku}, {s.quantity} in stock</p>
              </div>
              <span className="font-medium tabular-nums">{formatMoney(s.price)}</span>
              <Button variant="secondary" disabled={full} aria-label={`Add ${lineName(s)}`} onClick={() => onAdd(s)}><Plus className="size-4" aria-hidden="true" /><span className="max-sm:sr-only">Add</span></Button>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

function SaleLine({ stock, quantity, onChange, onRemove }: { stock: Stock; quantity: number; onChange: (quantity: number) => void; onRemove: () => void }) {
  const max = Math.min(stock.quantity, LIMITS.saleQuantity);
  const wrong = quantity < 1 ? "Enter a quantity of 1 or more." : quantity > max ? (max ? `Only ${max} available.` : "No longer available. Remove it.") : "";
  return (
    <li className="py-4 text-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 break-words"><p className="font-medium">{stock.productName}</p><p className="text-muted">{variantLabel(stock)}</p><p className="text-muted tabular-nums">{formatMoney(stock.price)} each</p></div>
        <p className="font-semibold tabular-nums">{formatMoney(saleTotal([{ price: stock.price, quantity }]))}</p>
      </div>
      <div className="mt-3 flex items-center gap-2">
        <Button variant="secondary" className="!px-3" aria-label={`One fewer ${lineName(stock)}`} disabled={quantity <= 1} onClick={() => onChange(quantity - 1)}><Minus className="size-4" aria-hidden="true" /></Button>
        <Input inputMode="numeric" aria-label={`Quantity of ${lineName(stock)}`} aria-invalid={wrong ? true : undefined} value={quantity || ""} onChange={(e) => onChange(Number(e.target.value.replace(/\D/g, "").slice(0, 5)))} className="!w-16 text-center" />
        <Button variant="secondary" className="!px-3" aria-label={`One more ${lineName(stock)}`} disabled={quantity >= max} onClick={() => onChange(quantity + 1)}><Plus className="size-4" aria-hidden="true" /></Button>
        <Button variant="ghost" className="ml-auto !px-3" aria-label={`Remove ${lineName(stock)}`} onClick={onRemove}><Trash2 className="size-4" aria-hidden="true" /></Button>
      </div>
      {wrong && <p role="alert" className="mt-2 font-medium text-danger">{wrong}</p>}
    </li>
  );
}

interface Line { stock: Stock; quantity: number }
const totalOf = (lines: Line[]) => saleTotal(lines.map((l) => ({ price: l.stock.price, quantity: l.quantity })));

function ConfirmSale({ lines, checkout, onClose, onSold, onRefused }: { lines: Line[]; checkout: Checkout; onClose: () => void; onSold: (order: Order) => void; onRefused: () => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const total = totalOf(lines);
  const ready = lines.length > 0 && lines.every((l) => l.quantity <= l.stock.quantity);

  const record = async () => {
    setBusy(true);
    setError("");
    try {
      onSold(await orderService.sellInStore({
        ...checkout, expectedTotal: total, items: lines.map((l) => ({ productVariantId: l.stock.productVariantId, quantity: l.quantity })),
      }));
    } catch (e) {
      setError(errorMessage(e));
      setBusy(false);
      onRefused();
    }
  };
  return (
    <Dialog title="Record this sale?" onClose={() => { if (!busy) onClose(); }}>
      <div className="space-y-4 text-sm">
        <ul className="space-y-2">
          {lines.map(({ stock, quantity }) => (
            <li key={stock.productVariantId} className="flex justify-between gap-4"><span className="min-w-0 break-words">{quantity} × {stock.productName} <span className="block text-muted">{variantLabel(stock)}</span></span><span className="tabular-nums">{formatMoney(saleTotal([{ price: stock.price, quantity }]))}</span></li>
          ))}
        </ul>
        <p className="flex justify-between gap-4 border-t border-line pt-3 text-lg font-bold text-navy"><span>Total</span><span className="tabular-nums">{formatMoney(total)}</span></p>
        <p className="break-words">Paid by {paymentMethodLabel(checkout.paymentMethod).toLowerCase()}{checkout.transactionId && `, transaction ID ${checkout.transactionId}`}.{" "}
          {(checkout.customerName || checkout.customerPhone) && <>Customer: {[checkout.customerName, checkout.customerPhone].filter(Boolean).join(", ")}.</>}</p>
        <p className="text-muted">Check that you have the money first. A recorded sale can&apos;t be cancelled.</p>
        {error && <p role="alert" className="rounded-xl bg-danger-tint px-3.5 py-2.5 font-medium text-danger">{error}</p>}
      </div>
      <div className="mt-6 flex justify-end gap-2">
        <Button variant="secondary" disabled={busy} onClick={onClose}>Go back</Button>
        <Button disabled={busy || !ready} onClick={record}>{busy && <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />}Record sale</Button>
      </div>
    </Dialog>
  );
}

function Recorded({ order, onNew }: { order: Order; onNew: () => void }) {
  // The receipt works without the branch's address, so a failure here isn't shown.
  const branch = useLoad(() => branchService.get(order.branchId));
  // Braces matter: scrollTo returns a promise in some browsers, and React would call it as a cleanup.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);
  return (
    <>
      <div className="print:hidden">
        <div className="mb-7 flex flex-wrap items-center justify-between gap-4">
          <h2 className="text-2xl font-bold tracking-tight text-navy">Sale #{order.id} recorded</h2>
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" onClick={() => window.print()}><Printer className="size-4" aria-hidden="true" />Print receipt</Button>
            <Button onClick={onNew}>New sale</Button>
          </div>
        </div>
      </div>
      <Receipt order={order} branch={branch.data} />
    </>
  );
}

export default function InStoreSalePage() {
  const manager = isManager(useSession().user);
  const [chosen, setChosen] = useState<Quantities>({});
  const [method, setMethod] = useState(CASH);
  const [checkout, setCheckout] = useState<Checkout | null>(null);
  const [sold, setSold] = useState<Order | null>(null);
  const stocks = useLoad(() => stockService.myBranch());

  if (sold) return <Recorded order={sold} onNew={() => { setSold(null); stocks.reload(); }} />;

  const set = (stock: Stock, quantity: number) => setChosen({ ...chosen, [stock.productVariantId]: quantity });
  const remove = (stock: Stock) => setChosen(Object.fromEntries(Object.entries(chosen).filter(([id]) => Number(id) !== stock.productVariantId)));
  return (
    <>
      <PageHeader note="For a customer buying at the counter." />
      <Load from={stocks}>
        {(list) => {
          if (!sellable(list, "").length && !Object.keys(chosen).length)
            return <Empty title="Your branch has nothing to sell">{manager ? <LinkButton href="/staff/stock" className="mt-2">Add stock</LinkButton> : "Ask your branch manager to add stock."}</Empty>;
          const lines = list.filter((s) => s.productVariantId in chosen).map((stock) => ({ stock, quantity: chosen[stock.productVariantId]! }));
          const ready = lines.every((l) => l.quantity >= 1 && l.quantity <= Math.min(l.stock.quantity, LIMITS.saleQuantity));
          return (
            <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_24rem]">
              <ProductPicker stocks={list} chosen={chosen} onAdd={(s) => set(s, (chosen[s.productVariantId] ?? 0) + 1)} />
              <Card>
                <h2 className="text-lg font-bold text-navy">This sale</h2>
                {lines.length ? (
                  <>
                    <ul className="divide-y divide-line">
                      {lines.map(({ stock, quantity }) => <SaleLine key={stock.productVariantId} stock={stock} quantity={quantity} onChange={(q) => set(stock, q)} onRemove={() => remove(stock)} />)}
                    </ul>
                    <p className="mb-5 flex flex-wrap justify-between gap-2 border-y border-line py-4 text-xl font-bold text-navy"><span>Total</span><span className="tabular-nums">{formatMoney(totalOf(lines))}</span></p>
                    <Form submit="Review sale" fields={checkoutFields(method)} onValues={(v) => setMethod(v.text("method"))} onSubmit={async (v) => {
                      if (!ready) throw new RuleError("Correct the quantities first.");
                      const details = { customerName: v.optional("customerName"), customerPhone: v.optional("customerPhone"), paymentMethod: v.text("method"), transactionId: v.optional("transactionId") };
                      requireTransactionId(details.paymentMethod, details.transactionId);
                      setCheckout(details);
                    }} />
                  </>
                ) : <p className="mt-4 flex items-center gap-2 text-sm text-muted"><ShoppingBag className="size-4" aria-hidden="true" />Add a product to start the sale.</p>}
              </Card>
              {checkout && <ConfirmSale lines={lines} checkout={checkout} onClose={() => setCheckout(null)} onRefused={stocks.reload}
                onSold={(order) => { setCheckout(null); setChosen({}); setMethod(CASH); setSold(order); }} />}
            </div>
          );
        }}
      </Load>
    </>
  );
}
