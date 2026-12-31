"use client";
import { Eye, SearchX, ShoppingBag } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { formatDate, formatMoney, paidDate, soldBy } from "@/business/format";
import type { Order, OrderStatus } from "@/business/models";
import { findPaid, isManager, nextOrderStatuses, paymentMethodLabel, paymentSummary } from "@/business/rules";
import { orderService, queryOrders, type OrderQuery } from "@/business/services/orderService";
import { useLoad } from "@/components/hooks";
import { OrderItems, OrderTable } from "@/components/order";
import { Pager, pageOf } from "@/components/pager";
import { useSession } from "@/components/session";
import { Button, ConfirmButton, Dialog, Empty, Input, LinkButton, Load, Loading, SearchInput, Status } from "@/components/ui";

const ACTIONS: Partial<Record<OrderStatus, [label: string, note: string]>> = {
  Confirmed: ["Confirm", "The items were set aside from your branch's stock when the order was placed."],
  Rejected: ["Reject", "The customer's order will be closed and its items go back into stock. This can't be undone."],
  Cancelled: ["Cancel order", "The items go back into stock. This can't be undone."],
  Processing: ["Start processing", "After this, the order can no longer be cancelled."],
  Shipped: ["Mark shipped", "Use this once the parcel has left the branch."],
  Delivered: ["Mark delivered", "Use this once the customer has the parcel."],
};

function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return <div className="min-w-0"><dt className="text-muted">{label}</dt><dd className="font-medium break-words">{children}</dd></div>;
}

function Details({ order, onClose, onChange }: { order: Order; onClose: () => void; onChange: () => void }) {
  const manager = isManager(useSession().user);
  const payment = paymentSummary(order);
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
        <span>Order <Status value={order.status} /></span><span>Payment <Status value={payment} /></span>
      </div>
      <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
        <Fact label="Order date">{formatDate(order.orderDate)}</Fact>
        <Fact label="Sold by">{soldBy(order)}</Fact>
        <Fact label="Customer">{order.customerName ?? "Walk-in customer"}</Fact>
        <Fact label="Customer phone">{order.customerPhone || "Not recorded"}</Fact>
        <Fact label="Delivery">{order.shippingAddress ?? "Collected in store"}</Fact>
      </dl>
      <OrderItems items={order.orderItems} total={order.totalAmount} />
      <section>
        <h3 className="mb-2 font-semibold text-navy">{order.payments.length > 1 ? "Payments" : "Payment"}</h3>
        {order.payments.length ? order.payments.map((p) => (
          <dl key={p.id} className="grid gap-x-6 gap-y-3 border-t border-line py-3 text-sm sm:grid-cols-2">
            <Fact label="Payment method">{paymentMethodLabel(p.paymentMethod)}</Fact>
            <Fact label="Transaction ID">{p.transactionId ?? (p.paymentMethod === "Cash" ? "None (cash)" : "Not recorded")}</Fact>
            <Fact label="Amount">{formatMoney(p.amount)} <Status value={p.status} /></Fact>
            <Fact label="Paid on">{paidDate(p)}</Fact>
          </dl>
        )) : <p className="text-sm text-muted">No payment has been made.</p>}
      </section>
      <div className="flex flex-wrap justify-end gap-2">
        <Button variant="secondary" onClick={onClose}>Close</Button>
        {nextOrderStatuses(order.status, manager).map((status) => {
          const [label, note] = ACTIONS[status] ?? [status, ""];
          const closing = status === "Rejected" || status === "Cancelled";
          return (
            <ConfirmButton key={status} label={label} title={`${label}: order #${order.id}`} confirm={label} danger={closing} variant={closing ? "secondary" : "primary"}
              message={<>{note}{status === "Delivered" && payment !== "Paid" && <strong className="mt-2 block text-danger">This order isn&apos;t paid yet.</strong>}{closing && findPaid(order) && <strong className="mt-2 block text-danger">This order is paid. Refund it on the Payments page.</strong>}</>}
              action={() => orderService.updateStatus(order, status)} success={`Order #${order.id} is now ${status.toLowerCase()}`} onDone={() => { onClose(); onChange(); }} />
          );
        })}
      </div>
    </div>
  );
}

/** Loads the order itself, so it opens whatever its status and whatever the list shows. */
function OrderDialog({ id, onClose, onChange }: { id: number; onClose: () => void; onChange: () => void }) {
  const order = useLoad(() => orderService.get(id), id);
  return (
    <Dialog wide title={`Order #${id}`} onClose={onClose}>
      <Load from={order}>{(o) => <Details order={o} onClose={onClose} onChange={onChange} />}</Load>
      {order.error && <div className="mt-4 flex justify-end"><Button variant="secondary" onClick={onClose}>Close</Button></div>}
    </Dialog>
  );
}

const STATUSES: OrderStatus[] = ["Pending", "Confirmed", "Processing", "Shipped", "Delivered", "Rejected", "Cancelled"];
const START: OrderQuery = { show: "open", search: "", from: "", to: "" };

const isDay = (value: string | null) => !!value && /^\d{4}-\d\d-\d\d$/.test(value);
/** Filters from the address, for example from a report's row. */
function readFilters(params: URLSearchParams): OrderQuery {
  const [show, from, to] = ["show", "from", "to"].map((name) => params.get(name));
  return { ...START, show: show === "all" || STATUSES.some((s) => s === show) ? show! : START.show, from: isDay(from) ? from! : "", to: isDay(to) ? to! : "" };
}

function OrderList({ orders, start, linkTo }: { orders: Order[]; start: OrderQuery; linkTo: (id: number) => string }) {
  const [query, setQuery] = useState(start);
  const [wantedPage, setPage] = useState(1);
  const change = (part: Partial<OrderQuery>) => { setQuery({ ...query, ...part }); setPage(1); };
  if (!orders.length) return <Empty icon={ShoppingBag} title="No orders yet" />;

  const found = queryOrders(orders, query);
  const at = pageOf(found, wantedPage);
  const narrowed = !!(query.search.trim() || query.from || query.to);
  const viewAll = () => {
    const all = { ...query, show: "all" };
    // Keeps the search if it finds something among all orders.
    change(queryOrders(orders, all).length ? all : { ...START, show: "all" });
  };
  const label = "mb-1 block text-xs font-semibold text-muted";
  return (
    <>
      <div role="search" aria-label="Order list" className="mb-4 grid grid-cols-2 items-end gap-3 rounded-2xl border border-line bg-surface p-4 shadow-card xl:grid-cols-[minmax(0,1fr)_11rem_10rem_10rem]">
        <SearchInput value={query.search} onChange={(e) => change({ search: e.target.value })} label="Search by order number or customer" placeholder="Order number or customer" className="col-span-2 xl:col-span-1" />
        <label className="col-span-2 xl:col-span-1"><span className={label}>Show</span>
          <select value={query.show} onChange={(e) => change({ show: e.target.value })} className="control">
            <option value="open">Open orders</option><option value="all">All orders</option>
            {STATUSES.map((s) => <option key={s}>{s}</option>)}
          </select>
        </label>
        <label className="min-w-0"><span className={label}>From</span><Input type="date" value={query.from} max={query.to || undefined} onChange={(e) => change({ from: e.target.value })} className="min-w-0 !px-2.5" /></label>
        <label className="min-w-0"><span className={label}>To</span><Input type="date" value={query.to} min={query.from || undefined} onChange={(e) => change({ to: e.target.value })} className="min-w-0 !px-2.5" /></label>
      </div>
      <div className="mb-3 flex min-h-11 items-center justify-between gap-3 text-sm">
        <p role="status" className="text-muted">{found.length} {found.length === 1 ? "order" : "orders"}{found.length < orders.length && ` of ${orders.length}`}</p>
        {narrowed && <Button variant="quiet" className="!px-0" onClick={() => change({ ...START, show: query.show })}>Clear search and dates</Button>}
      </div>
      {found.length ? (
        <OrderTable showCustomer orders={at.shown} action={(o) => (
          <LinkButton variant="secondary" href={linkTo(o.id)} scroll={false} aria-label={`Open order ${o.id}`}><Eye className="size-4" aria-hidden="true" />Open</LinkButton>
        )} />
      ) : (
        <Empty icon={narrowed ? SearchX : ShoppingBag} title={narrowed ? "No orders match" : query.show === "open" ? "No open orders" : `No ${query.show.toLowerCase()} orders`}>
          <Button className="mt-2" onClick={viewAll}>View all orders</Button>
        </Empty>
      )}
      <Pager at={at} onPage={setPage} />
    </>
  );
}

function Orders() {
  const router = useRouter();
  // The open order is in the address, so other pages can link straight to it.
  const params = useSearchParams();
  const opened = Number(params.get("order"));
  const filters = new URLSearchParams(params);
  filters.delete("order");
  const address = filters.size ? `/staff/orders?${filters}` : "/staff/orders";
  const orders = useLoad(() => orderService.forBranch());
  return (
    <>
      <Load from={orders}>{(all) => <OrderList key={address} orders={all} start={readFilters(filters)} linkTo={(id) => `${address}${filters.size ? "&" : "?"}order=${id}`} />}</Load>
      {opened > 0 && <OrderDialog id={opened} onClose={() => router.replace(address, { scroll: false })} onChange={orders.reload} />}
    </>
  );
}

export default function StaffOrdersPage() {
  return <Suspense fallback={<Loading />}><Orders /></Suspense>;
}
