"use client";
import { ArrowDown, ArrowUp, ChartColumn, ChevronLeft, ChevronRight, Download, Printer, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { formatDate, formatMoney } from "@/business/format";
import type { Report } from "@/business/models";
import { paymentMethodLabel } from "@/business/rules";
import { employeeService } from "@/business/services/organisationService";
import {
  MONTHS, notLater, ordersAddress, readReportQuery, REPORT_COLUMNS, reportAddress, reportCsv, reportFileName, reportName, reportService, reportYears, rowName, stepReport, thisMonth,
  type ReportQuery,
} from "@/business/services/reportService";
import { PeriodComparison, RankedBars, SalesTrend, type Ranked } from "@/components/charts";
import { Gate } from "@/components/gate";
import { useLoad } from "@/components/hooks";
import { Button, Card, Empty, Load, Loading, Skeleton, SkeletonGroup, Stat, TableCard } from "@/components/ui";

const count = (n: number, one: string, many = `${one}s`) => `${n.toLocaleString("en")} ${n === 1 ? one : many}`;

function downloadCsv(report: Report) {
  // The mark at the start tells Excel that the file is UTF-8.
  const url = URL.createObjectURL(new Blob(["\ufeff", reportCsv(report)], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = reportFileName(report);
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function Controls({ query, report }: { query: ReportQuery; report?: Report }) {
  const router = useRouter();
  const go = (next: ReportQuery) => router.push(reportAddress(next), { scroll: false });
  const now = thisMonth();
  const annual = query.period === "annual";
  const step = (by: 1 | -1, label: string, Icon: typeof ChevronLeft) => {
    const next = stepReport(query, by);
    return <Button variant="secondary" aria-label={label} className="!px-3" disabled={!next} onClick={() => next && go(next)}><Icon className="size-4" aria-hidden="true" /></Button>;
  };
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-surface p-4 shadow-card print:hidden">
      <div className="flex flex-wrap items-center gap-3">
        <div role="group" aria-label="Report type" className="flex gap-2">
          <Button variant={annual ? "secondary" : "primary"} aria-pressed={!annual} onClick={() => go(notLater({ ...query, period: "monthly" }))}>Monthly</Button>
          <Button variant={annual ? "primary" : "secondary"} aria-pressed={annual} onClick={() => go({ ...query, period: "annual" })}>Annual</Button>
        </div>
        <div className="flex items-center gap-2">
          {step(-1, annual ? "Previous year" : "Previous month", ChevronLeft)}
          {!annual && (
            <select aria-label="Month" value={query.month} onChange={(e) => go({ ...query, month: Number(e.target.value) })} className="control !w-auto">
              {MONTHS.map((name, i) => <option key={name} value={i + 1} disabled={query.year === now.year && i + 1 > now.month}>{name}</option>)}
            </select>
          )}
          <select aria-label="Year" value={query.year} onChange={(e) => go(notLater({ ...query, year: Number(e.target.value) }))} className="control !w-auto">
            {reportYears(query.year).map((year) => <option key={year}>{year}</option>)}
          </select>
          {step(1, annual ? "Next year" : "Next month", ChevronRight)}
        </div>
      </div>
      <div className="flex gap-2">
        <Button variant="secondary" disabled={!report} onClick={() => report && downloadCsv(report)}><Download className="size-4" aria-hidden="true" />Export CSV</Button>
        <Button variant="secondary" disabled={!report} onClick={() => window.print()}><Printer className="size-4" aria-hidden="true" />Print</Button>
      </div>
    </div>
  );
}

/** What someone should know before reading the numbers. */
function Notes({ report: r }: { report: Report }) {
  const warnings = [
    r.paymentsWithoutDate > 0 && `${count(r.paymentsWithoutDate, "payment")} in this period ${r.paymentsWithoutDate === 1 ? "has" : "have"} no recorded date, so the order date is used instead.`,
    r.paidOnClosedOrders > 0 && `Net sales include ${formatMoney(r.paidOnClosedOrdersAmount)} from ${count(r.paidOnClosedOrders, "payment")} on cancelled or rejected orders. Refund ${r.paidOnClosedOrders === 1 ? "it" : "them"} on the Payments page if the money was returned.`,
  ].filter((w) => w !== false);
  return (
    <>
      {r.inProgress && <p className="text-sm text-muted">{reportName(r.period, r.start)} isn&apos;t over yet. It is compared with the whole of {reportName(r.period, r.previousStart)}.</p>}
      {warnings.map((text) => (
        <p key={text} role="status" className="flex gap-3 rounded-xl bg-warning-tint px-4 py-3 text-sm text-warning"><TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />{text}</p>
      ))}
    </>
  );
}

const CARDS: { label: string; key: keyof Report["changes"]; money?: boolean; /** More of it is bad news. */ bad?: boolean }[] = [
  { label: "Net sales", key: "netSales", money: true }, { label: "Paid orders", key: "paidOrders" }, { label: "Units sold", key: "unitsSold" },
  { label: "Average order value", key: "averageOrderValue", money: true }, { label: "Refunded amount", key: "refunds", money: true, bad: true }, { label: "Cancelled orders", key: "cancelledOrders", bad: true },
];

function Change({ change, bad, empty, before }: { change: number | null; bad?: boolean; empty: boolean; before: string }) {
  if (empty) return "No paid orders";
  if (change === null) return "No earlier data";
  if (change === 0) return `Same as ${before}`;
  const Icon = change > 0 ? ArrowUp : ArrowDown;
  return (
    <span className="flex flex-wrap items-center gap-x-1.5">
      <span className={`inline-flex items-center gap-1 font-semibold ${change > 0 === !bad ? "text-success" : "text-danger"}`}>
        <Icon className="size-3.5" aria-hidden="true" /><span className="sr-only">{change > 0 ? "Up" : "Down"}</span>{Math.abs(change).toLocaleString("en")}%
      </span>
      from {before}
    </span>
  );
}

function Cards({ report }: { report: Report }) {
  const before = reportName(report.period, report.previousStart);
  return (
    <dl className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-3 print:grid-cols-3">
      {CARDS.map(({ label, key, money, bad }) => {
        const value = report.totals[key];
        return <Stat key={key} label={label} value={<span className="max-sm:text-lg">{value === null ? "–" : money ? formatMoney(value) : value.toLocaleString("en")}</span>}
          note={<Change change={report.changes[key]} bad={bad} empty={value === null} before={before} />} />;
      })}
    </dl>
  );
}

function Panel({ title, note, className, children }: { title: string; note?: string; className?: string; children: React.ReactNode }) {
  return (
    <Card className={`min-w-0 ${className ?? ""}`}>
      <h2 className="font-semibold text-navy">{title}</h2>
      {note && <p className="mt-0.5 text-sm text-muted">{note}</p>}
      <div className="mt-4">{children}</div>
    </Card>
  );
}
const Ranking = ({ items, none = "No paid orders in this period." }: { items: Ranked[]; none?: string }) =>
  items.length ? <RankedBars items={items} /> : <p className="py-6 text-center text-sm text-muted">{none}</p>;

function Charts({ report: r }: { report: Report }) {
  const annual = r.period === "annual";
  const before = reportName(r.period, r.previousStart);
  const sold = (s: { sales: number; unitsSold: number }) => [{ label: "Sales", value: formatMoney(s.sales) }, { label: "Units sold", value: s.unitsSold.toLocaleString("en") }];
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:gap-6 print:grid-cols-2">
      <Panel title="Net sales trend" note={annual ? "By month" : "By day"} className="lg:col-span-2 print:col-span-2"><SalesTrend report={r} /></Panel>
      <Panel title="Compared with the previous period" note={`Net sales, ${reportName(r.period, r.start)} and ${before}`} className="lg:col-span-2 print:col-span-2"><PeriodComparison report={r} /></Panel>
      <Panel title="Top products" note="By sales">
        <Ranking items={r.topProducts.map((p) => ({ key: p.productId, name: p.name, value: p.sales, label: `${count(p.unitsSold, "unit")}, ${formatMoney(p.sales)}`, details: [{ label: "Model", value: p.model }, ...sold(p)] }))} />
      </Panel>
      <Panel title="Sales by category">
        <Ranking items={r.categories.map((c) => ({ key: c.categoryId, name: c.name, value: c.sales, label: formatMoney(c.sales), details: sold(c) }))} />
      </Panel>
      <Panel title="Payments by method" note="Paid payments">
        <Ranking none="No paid payments in this period." items={r.paymentMethods.map((m) => ({ key: m.method, name: paymentMethodLabel(m.method), value: m.amount, label: formatMoney(m.amount), details: [{ label: "Amount", value: formatMoney(m.amount) }, { label: "Payments", value: m.payments.toLocaleString("en") }] }))} />
      </Panel>
      <Panel title="Orders by status" note="By order date">
        <Ranking none="No orders were placed in this period." items={r.orderStatuses.map((s) => ({ key: s.status, name: s.status, value: s.orders, label: s.orders.toLocaleString("en"), details: [{ label: "Orders", value: s.orders.toLocaleString("en") }] }))} />
      </Panel>
    </div>
  );
}

function Records({ report: r }: { report: Report }) {
  const cell = (value: number | null, money?: boolean) => (value === null ? "–" : money ? formatMoney(value) : value.toLocaleString("en"));
  return (
    <section className="print:!break-inside-auto">
      <h2 className="text-lg font-bold text-navy">Records</h2>
      <p className="mt-1 mb-4 text-sm text-muted">Orders and cancelled orders go by order date; paid orders, units, sales and refunds by payment date.<span className="print:hidden"> Open a {r.period === "annual" ? "month" : "day"} to see the orders placed then.</span></p>
      <div className="[@media_screen]:[&_td]:!h-11 [@media_screen]:[&_td]:!px-3.5 [@media_screen]:[&_td]:!py-2 [@media_screen]:[&_th]:!px-3.5">
        <TableCard>
          <thead><tr><th>{r.period === "annual" ? "Month" : "Day"}</th>{REPORT_COLUMNS.map((c) => <th key={c.label} className="num">{c.label}</th>)}</tr></thead>
          <tbody>
            {r.rows.map((row) => (
              // The link covers its whole row
              <tr key={row.start} className="relative">
                <td><Link href={ordersAddress(row)} aria-label={`Orders placed in ${rowName(r.period, row.start)}`} className="font-medium text-brand after:absolute after:inset-0 print:text-ink">{rowName(r.period, row.start)}</Link></td>
                {REPORT_COLUMNS.map((c) => <td key={c.label} className="num">{cell(c.value(row), c.money)}</td>)}
              </tr>
            ))}
          </tbody>
          <tfoot className="bg-paper font-bold text-navy"><tr><td>Total</td>{REPORT_COLUMNS.map((c) => <td key={c.label} className="num">{cell(c.value(r.totals), c.money)}</td>)}</tr></tfoot>
        </TableCard>
      </div>
    </section>
  );
}

function ReportView({ report: r, branch }: { report: Report; branch: string }) {
  const nothing = !r.totals.orders && !r.totals.netSales && !r.totals.refunds;
  return (
    <div className="space-y-6">
      <div className="hidden print:block">
        <h1 className="text-xl font-bold text-navy">{branch}: report for {reportName(r.period, r.start)}</h1>
        <p className="text-sm text-muted">Printed {formatDate(new Date().toISOString())}</p>
      </div>
      <Notes report={r} />
      <Cards report={r} />
      {nothing ? <Empty icon={ChartColumn} title={`No orders or payments in ${reportName(r.period, r.start)}`}>Choose another {r.period === "annual" ? "year" : "month"} above.</Empty> : (
        <>
          {r.insights.length > 0 && (
            <Panel title="Analysis"><ul className="list-disc space-y-1.5 pl-5 text-sm marker:text-brand">{r.insights.map((text) => <li key={text}>{text}</li>)}</ul></Panel>
          )}
          <Charts report={r} />
        </>
      )}
      <Records report={r} />
    </div>
  );
}

const LoadingReport = () => (
  <SkeletonGroup className="space-y-6">
    <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-3">{CARDS.map((c) => <Skeleton key={c.key} className="h-32 !rounded-2xl" />)}</div>
    <Skeleton className="h-80 !rounded-2xl" />
  </SkeletonGroup>
);

function Reports() {
  const query = readReportQuery(useSearchParams());
  const branch = useLoad(async () => (await employeeService.me()).branchName);
  const report = useLoad(() => reportService.get(query), reportAddress(query));
  return (
    <div data-report className="space-y-6">
      <Controls query={query} report={report.data} />
      <Load from={report} skeleton={<LoadingReport />}>{(r) => <ReportView report={r} branch={branch.data ?? "Your branch"} />}</Load>
    </div>
  );
}

export default function StaffReportsPage() {
  return <Gate allow="manager"><Suspense fallback={<Loading />}><Reports /></Suspense></Gate>;
}
