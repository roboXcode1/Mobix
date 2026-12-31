"use client";
import { ChartNoAxesColumn } from "lucide-react";
import { useState } from "react";
import { formatMoney } from "@/business/format";
import type { SalesPeriod } from "@/business/models";
import { orderService } from "@/business/services/orderService";
import { useLoad } from "@/components/hooks";
import { OrderTable } from "@/components/order";
import { Button, Empty, LinkButton, Load, PageHeader, Stat, Stats } from "@/components/ui";

const PERIODS: [SalesPeriod, string][] = [["today", "Today"], ["7days", "7 days"], ["30days", "30 days"]];

export default function MySalesPage() {
  const [period, setPeriod] = useState<SalesPeriod>("today");
  const sales = useLoad(() => orderService.mySales(period), period);
  return (
    <>
      <PageHeader note="In-store sales you recorded. Refunded payments aren't counted in the total.">
        <div role="group" aria-label="Period" className="flex gap-2">
          {PERIODS.map(([value, label]) => <Button key={value} variant={period === value ? "primary" : "secondary"} aria-pressed={period === value} onClick={() => setPeriod(value)}>{label}</Button>)}
        </div>
      </PageHeader>
      <Load from={sales}>
        {(s) => (
          <div className="space-y-6">
            <Stats><Stat label="Total sales" value={formatMoney(s.totalSales)} /><Stat label="Orders" value={s.orderCount} /></Stats>
            {s.orders.length ? <OrderTable showCustomer orders={s.orders} action={(o) => <LinkButton variant="quiet" href={`/staff/orders?order=${o.id}`} aria-label={`View order ${o.id}`}>View</LinkButton>} />
              : <Empty icon={ChartNoAxesColumn} title="No sales in this period"><LinkButton href="/staff/sale" className="mt-2">New sale</LinkButton></Empty>}
          </div>
        )}
      </Load>
    </>
  );
}
