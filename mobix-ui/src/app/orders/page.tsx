"use client";
import { Eye, Package } from "lucide-react";
import { orderService } from "@/business/services/orderService";
import { dashboardService } from "@/business/services/organisationService";
import { Gate } from "@/components/gate";
import { useLoad } from "@/components/hooks";
import { OrderTable } from "@/components/order";
import { Empty, LinkButton, Load, PageHeader, Stat, Stats } from "@/components/ui";

function Orders() {
  const page = useLoad(async () => {
    const [orders, summary] = await Promise.all([orderService.mine(), dashboardService.customer()]);
    return { orders, summary };
  });
  return (
    <>
      <PageHeader title="Your orders" />
      <Load from={page}>
        {({ orders, summary }) => orders.length ? (
          <div className="space-y-6">
            <Stats><Stat label="Orders" value={summary.totalOrders} /><Stat label="Pending" value={summary.pendingOrders} /><Stat label="Delivered" value={summary.completedOrders} /><Stat label="Items in cart" value={summary.cartItemCount} /></Stats>
            <OrderTable orders={orders} action={(o) => <LinkButton variant="secondary" href={`/orders/${o.id}`} aria-label={`View order ${o.id}`}><Eye className="size-4" aria-hidden="true" />View</LinkButton>} />
          </div>
        ) : <Empty icon={Package} title="You haven't ordered anything yet"><LinkButton href="/products" className="mt-2">Browse products</LinkButton></Empty>}
      </Load>
    </>
  );
}
export default function OrdersPage() {
  return <Gate allow="customer"><Orders /></Gate>;
}
