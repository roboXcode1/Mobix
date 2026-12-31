"use client";
import { formatMoney, variantLabel } from "@/business/format";
import type { Employee, Order } from "@/business/models";
import { isManager } from "@/business/rules";
import { dashboardService, employeeService } from "@/business/services/organisationService";
import { reportName, reportService, thisMonth } from "@/business/services/reportService";
import { useLoad } from "@/components/hooks";
import { OrderTable } from "@/components/order";
import { useSession } from "@/components/session";
import { MiniTrend } from "@/components/charts";
import { Card, Empty, LinkButton, Load, Skeleton, SkeletonGroup, Stat, Stats, Status } from "@/components/ui";

function ManagerSummary() {
  const summary = useLoad(() => dashboardService.manager());
  return (
    <Load from={summary}>
      {(m) => (
        <section className="space-y-4">
          <h2 className="text-lg font-bold text-navy">Branch performance</h2>
          <Stats><Stat label="Employees" value={m.totalBranchEmployees} /><Stat label="All orders" value={m.totalBranchOrders} /><Stat label="Open and delivered orders" value={formatMoney(m.totalBranchSales)} /><Stat label="Delivered sales" value={formatMoney(m.deliveredSales)} /></Stats>
          <div className="grid gap-4 md:grid-cols-2">
            <Card><h3 className="mb-3 font-medium">Orders by status</h3>
              {m.totalBranchOrders ? <ul className="space-y-2">{Object.entries(m.orderStatusBreakdown).map(([s, n]) => <li key={s} className="flex justify-between"><Status value={s} /><span className="tabular-nums">{n}</span></li>)}</ul> : <p className="text-sm text-muted">No orders yet.</p>}
            </Card>
            <Card><h3 className="mb-3 font-medium">Low stock</h3>
              {m.lowStockProducts.length ? <ul className="space-y-2 text-sm">{m.lowStockProducts.map((s) => <li key={s.id} className="flex justify-between gap-3"><span>{s.productName} <span className="block text-muted">{variantLabel(s)}</span></span><span className="tabular-nums">{s.quantity} left</span></li>)}</ul> : <p className="text-sm text-muted">Nothing is running low.</p>}
            </Card>
          </div>
        </section>
      )}
    </Load>
  );
}

function ThisMonth() {
  const report = useLoad(() => reportService.get(thisMonth()));
  return (
    <Card>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-x-4">
        <h2 className="text-lg font-bold text-navy">This month</h2>
        <LinkButton href="/staff/reports" variant="quiet" className="!px-0">View reports</LinkButton>
      </div>
      <Load from={report} skeleton={<SkeletonGroup className="flex flex-wrap items-end gap-6"><Skeleton className="h-14 w-40" /><Skeleton className="h-16 min-w-48 flex-1" /></SkeletonGroup>}>
        {(r) => (
          <div className="flex flex-wrap items-end gap-x-8 gap-y-4">
            <p><span className="block text-sm text-muted">Net sales, {reportName(r.period, r.start)}</span><span className="mt-1 block text-2xl font-bold text-navy">{formatMoney(r.totals.netSales)}</span></p>
            <div className="min-w-48 flex-1"><MiniTrend report={r} /></div>
          </div>
        )}
      </Load>
    </Card>
  );
}

function Hero({ me, children }: { me: Employee; children: React.ReactNode }) {
  return (
    <div className="hero-surface mb-6 rounded-3xl p-6 text-white sm:p-8">
      <p className="text-sm text-white/70">{me.name}, {me.designation}</p>
      <h2 className="mt-1 text-2xl font-bold break-words sm:text-3xl">{me.branchName ?? "Your branch"}</h2>
      <div className="mt-5 flex flex-wrap gap-3">{children}</div>
    </div>
  );
}

function RecentOrders({ orders }: { orders: Order[] }) {
  return (
    <section>
      <h2 className="mb-4 text-lg font-bold text-navy">Recent orders</h2>
      {orders.length ? <OrderTable showCustomer orders={orders} action={(o) => <LinkButton variant="quiet" href={`/staff/orders?order=${o.id}`} aria-label={`Manage order ${o.id}`}>Manage</LinkButton>} /> : <Empty title="No orders yet" />}
    </section>
  );
}

function SalesOverview() {
  const page = useLoad(async () => {
    const [summary, me] = await Promise.all([dashboardService.sales(), employeeService.me()]);
    return { summary, me };
  });
  return (
    <Load from={page}>
      {({ summary: s, me }) => (
        <div className="space-y-8">
          <div>
            <Hero me={me}><LinkButton href="/staff/sale">New sale</LinkButton><LinkButton href="/staff/orders" variant="secondary">View orders</LinkButton></Hero>
            <Stats><Stat label="My sales today" value={formatMoney(s.mySalesToday)} /><Stat label="My orders today" value={s.myOrdersToday} /><Stat label="Pending orders" value={s.pendingOrderCount} /><Stat label="Low stock" value={s.lowStockProductCount} /></Stats>
          </div>
          <RecentOrders orders={s.recentOrders} />
        </div>
      )}
    </Load>
  );
}

export default function StaffPage() {
  return isManager(useSession().user) ? <ManagerOverview /> : <SalesOverview />;
}

function ManagerOverview() {
  const page = useLoad(async () => {
    const [summary, me] = await Promise.all([dashboardService.employee(), employeeService.me()]);
    return { summary, me };
  });
  return (
    <Load from={page}>
      {({ summary: s, me }) => (
        <div className="space-y-8">
          <div>
            <Hero me={me}><LinkButton href="/staff/orders">Manage orders</LinkButton><LinkButton href="/staff/stock" variant="secondary">Branch stock</LinkButton></Hero>
            <Stats><Stat label="Pending orders" value={s.pendingOrderCount} /><Stat label="Processing" value={s.processingOrderCount} /><Stat label="Delivered" value={s.deliveredOrderCount} /><Stat label="Low-stock items" value={s.lowStockProductCount} /><Stat label="Products listed" value={s.totalProducts} /><Stat label="Units in stock" value={s.totalBranchStockQuantity} /></Stats>
          </div>
          <ThisMonth />
          <RecentOrders orders={s.recentOrders} />
          <ManagerSummary />
        </div>
      )}
    </Load>
  );
}
