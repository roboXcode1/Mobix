"use client";
import { useState } from "react";
import type { Order, OrderStatus } from "@/business/models";
import { isClosed, nextOrderStatuses, paymentSummary } from "@/business/rules";
import { orderService } from "@/business/services/orderService";
import { useLoad } from "@/components/hooks";
import { OrderItems, OrderTable } from "@/components/order";
import { Button, ConfirmButton, Dialog, Empty, Load, PageHeader } from "@/components/ui";

const ACTIONS: Partial<Record<OrderStatus, [label: string, note: string]>> = {
  Confirmed: ["Confirm", "This takes the items out of your branch's stock."],
  Rejected: ["Reject", "The customer's order will be closed. This can't be undone."],
  Cancelled: ["Cancel order", "If the order was confirmed, its items go back into stock. This can't be undone."],
  Processing: ["Start processing", "After this, the order can no longer be cancelled."],
  Shipped: ["Mark shipped", "Use this once the parcel has left the branch."],
  Delivered: ["Mark delivered", "Use this once the customer has the parcel."],
};

function Details({ order, onChange }: { order: Order; onChange: () => void }) {
  const [open, setOpen] = useState(false);
  const payment = paymentSummary(order);
  return (
    <>
      <Button variant="secondary" aria-label={`Open order ${order.id}`} onClick={() => setOpen(true)}>Open</Button>
      {open && (
        <Dialog title={`Order #${order.id}`} onClose={() => setOpen(false)}>
          <div className="space-y-4 whitespace-normal text-left">
            <p className="text-sm break-words"><strong className="font-medium">{order.customerName}</strong><br />{order.shippingAddress}</p>
            <OrderItems items={order.orderItems} total={order.totalAmount} />
            <div className="flex flex-wrap justify-end gap-2">
              <Button variant="secondary" onClick={() => setOpen(false)}>Close</Button>
              {nextOrderStatuses(order.status).map((status) => {
                const [label, note] = ACTIONS[status] ?? [status, ""];
                const closing = status === "Rejected" || status === "Cancelled";
                return (
                  <ConfirmButton key={status} label={label} title={`${label}: order #${order.id}`} confirm={label} danger={closing} variant={closing ? "secondary" : "primary"}
                    message={<>{note}{status === "Delivered" && payment !== "Paid" && <strong className="mt-2 block text-danger">This order isn&apos;t paid yet.</strong>}{closing && payment === "Paid" && <strong className="mt-2 block text-danger">This order is paid. Refund it on the Payments page.</strong>}</>}
                    action={() => orderService.updateStatus(order, status)} success={`Order #${order.id} is now ${status.toLowerCase()}`} onDone={() => { setOpen(false); onChange(); }} />
                );
              })}
            </div>
          </div>
        </Dialog>
      )}
    </>
  );
}

export default function StaffOrdersPage() {
  const orders = useLoad(() => orderService.forBranch());
  const [show, setShow] = useState("open");
  return (
    <>
      <PageHeader title="Orders">
        <select aria-label="Show orders" value={show} onChange={(e) => setShow(e.target.value)} className="control !w-auto">
          <option value="open">Open orders</option><option value="all">All orders</option>
          {["Pending", "Confirmed", "Processing", "Shipped", "Delivered", "Rejected", "Cancelled"].map((s) => <option key={s}>{s}</option>)}
        </select>
      </PageHeader>
      <Load from={orders}>
        {(all) => {
          const list = all.filter((o) => show === "all" || (show === "open" ? !isClosed(o) && o.status !== "Delivered" : o.status === show));
          return list.length ? <OrderTable showCustomer orders={list} action={(o) => <Details order={o} onChange={orders.reload} />} /> : <Empty title="No orders here" />;
        }}
      </Load>
    </>
  );
}
