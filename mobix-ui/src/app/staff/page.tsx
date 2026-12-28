"use client";
import { formatMoney } from "@/business/format";
import { isManager } from "@/business/rules";
import { dashboardService, employeeService } from "@/business/services/organisationService";
import { useLoad } from "@/components/hooks";
import { OrderTable } from "@/components/order";
import { useSession } from "@/components/session";
import { Card, Empty, LinkButton, Load, PageHeader, Stat, Stats, Status } from "@/components/ui";

function ManagerSummary() {
  const summary = useLoad(() => dashboardService.manager());
  return (
    <Load from={summary}>
      {(m) => (
        <section className="space-y-4">
          <h2 className="text-lg font-semibold">Branch performance</h2>
          <Stats><Stat label="Employees" value={m.totalBranchEmployees} /><Stat label="All orders" value={m.totalBranchOrders} /><Stat label="Open and delivered orders" value={formatMoney(m.totalBranchSales)} /><Stat label="Delivered sales" value={formatMoney(m.deliveredSales)} /></Stats>
          <div className="grid gap-4 md:grid-cols-2">
            <Card><h3 className="mb-3 font-medium">Orders by status</h3>
              {m.totalBranchOrders ? <ul className="space-y-2">{Object.entries(m.orderStatusBreakdown).map(([s, n]) => <li key={s} className="flex justify-between"><Status value={s} /><span className="tabular-nums">{n}</span></li>)}</ul> : <p className="text-sm text-muted">No orders yet.</p>}
            </Card>
            <Card><h3 className="mb-3 font-medium">Low stock</h3>
              {m.lowStockProducts.length ? <ul className="space-y-2 text-sm">{m.lowStockProducts.map((s) => <li key={s.id} className="flex justify-between gap-3"><span>{s.productName}</span><span className="tabular-nums">{s.quantity} left</span></li>)}</ul> : <p className="text-sm text-muted">Nothing is running low.</p>}
            </Card>
          </div>
        </section>
      )}
    </Load>
  );
}

export default function StaffPage() {
  const { user } = useSession();
  const page = useLoad(async () => {
    const [summary, me] = await Promise.all([dashboardService.employee(), employeeService.me()]);
    return { summary, me };
  });
  return (
    <Load from={page}>
      {({ summary: s, me }) => (
        <div className="space-y-8">
          <div>
            <PageHeader title={me.branchName ?? "Your branch"} note={`${me.name}, ${me.designation}`} />
            <Stats><Stat label="Pending orders" value={s.pendingOrderCount} /><Stat label="Processing" value={s.processingOrderCount} /><Stat label="Delivered" value={s.deliveredOrderCount} /><Stat label="Low-stock phones" value={s.lowStockProductCount} /></Stats>
          </div>
          <section>
            <h2 className="mb-4 text-lg font-semibold">Recent orders</h2>
            {s.recentOrders.length ? <OrderTable showCustomer orders={s.recentOrders} action={() => <LinkButton variant="quiet" href="/staff/orders">Manage</LinkButton>} /> : <Empty title="No orders yet" />}
          </section>
          {isManager(user) && <ManagerSummary />}
        </div>
      )}
    </Load>
  );
}
