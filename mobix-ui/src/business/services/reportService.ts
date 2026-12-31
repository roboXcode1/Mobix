import { reportRepository } from "@/data/repositories/reportRepository";
import { dayOf } from "../format";
import type { Report, ReportPeriod, ReportRow, ReportTotals } from "../models";

/** Annual reports keep the month, so switching back returns to it. */
export interface ReportQuery { period: ReportPeriod; year: number; month: number }

/** Same first year as ReportService in the BLL. */
const FIRST_YEAR = 2000;
export const MONTHS = Array.from({ length: 12 }, (_, i) => new Date(Date.UTC(2000, i)).toLocaleDateString("en", { month: "long", timeZone: "UTC" }));

export const today = () => dayOf(new Date().toISOString());
export function thisMonth(): ReportQuery {
  const [year, month] = today().split("-").map(Number);
  return { period: "monthly", year, month };
}

/** A month or year that hasn't started becomes the current one. */
export function notLater(query: ReportQuery): ReportQuery {
  const now = thisMonth();
  if (query.year > now.year) return { ...now, period: query.period };
  return query.year === now.year && query.month > now.month ? { ...query, month: now.month } : query;
}

/** The address bar can hold anything; whatever makes no sense becomes the current month. */
export function readReportQuery(params: { get: (name: string) => string | null }): ReportQuery {
  const now = thisMonth();
  const whole = (name: string, min: number, max: number, other: number) => {
    const value = Number(params.get(name) ?? NaN);
    return Number.isInteger(value) && value >= min && value <= max ? value : other;
  };
  return notLater({
    period: params.get("period") === "annual" ? "annual" : "monthly",
    year: whole("year", FIRST_YEAR, now.year, now.year),
    month: whole("month", 1, 12, now.month),
  });
}
export const reportAddress = ({ period, year, month }: ReportQuery) => `/staff/reports?period=${period}&year=${year}&month=${month}`;

/** The period before (-1) or after (1), or null when there is none. */
export function stepReport(query: ReportQuery, by: 1 | -1): ReportQuery | null {
  const now = thisMonth();
  const annual = query.period === "annual";
  const months = query.year * 12 + query.month - 1 + (annual ? by * 12 : by);
  const year = Math.floor(months / 12);
  if (year < FIRST_YEAR || year > now.year || (!annual && months > now.year * 12 + now.month - 1)) return null;
  return notLater({ period: query.period, year, month: (months % 12) + 1 });
}

/** Recent years, and the chosen one if it is older. */
export function reportYears(chosen: number) {
  const { year } = thisMonth();
  const recent = Array.from({ length: 6 }, (_, i) => year - i);
  return recent.includes(chosen) ? recent : [...recent, chosen];
}

const dayName = (day: string, options: Intl.DateTimeFormatOptions) => new Date(`${day}T00:00:00Z`).toLocaleDateString("en", { ...options, timeZone: "UTC" });
/** "December 2026" or "2026" */
export const reportName = (period: ReportPeriod, start: string) => dayName(start, period === "annual" ? { year: "numeric" } : { month: "long", year: "numeric" });
/** "Dec 31" or "December" */
export const rowName = (period: ReportPeriod, start: string) => dayName(start, period === "annual" ? { month: "long" } : { month: "short", day: "numeric" });
/** Short enough for an axis: "31" or "Dec" */
export const axisName = (period: ReportPeriod, start: string) => (period === "annual" ? dayName(start, { month: "short" }) : String(Number(start.slice(8))));

/** Every order placed in the row's days, whatever its status. */
export const ordersAddress = (row: ReportRow) => `/staff/orders?show=all&from=${row.start}&to=${row.end}`;

/** The table and the CSV file are both made from these. */
export const REPORT_COLUMNS: { label: string; value: (t: ReportTotals) => number | null; money?: boolean }[] = [
  { label: "Orders", value: (t) => t.orders },
  { label: "Paid orders", value: (t) => t.paidOrders },
  { label: "Units sold", value: (t) => t.unitsSold },
  { label: "Paid sales", value: (t) => t.netSales, money: true },
  { label: "Refunds", value: (t) => t.refunds, money: true },
  { label: "Cancelled orders", value: (t) => t.cancelledOrders },
  { label: "Average order value", value: (t) => t.averageOrderValue, money: true },
];

export function reportCsv(report: Report) {
  const cells = (t: ReportTotals) => REPORT_COLUMNS.map((c) => c.value(t) ?? "");
  const lines = [
    ["Period", ...REPORT_COLUMNS.map((c) => (c.money ? `${c.label} (BDT)` : c.label))],
    ...report.rows.map((r) => [report.period === "annual" ? r.start.slice(0, 7) : r.start, ...cells(r)]),
    ["Total", ...cells(report.totals)],
  ];
  return lines.map((line) => line.join(",")).join("\r\n") + "\r\n";
}
export const reportFileName = (report: Report) => `mobix-report-${report.start.slice(0, report.period === "annual" ? 4 : 7)}.csv`;

export const reportService = {
  get: ({ period, year, month }: ReportQuery) => reportRepository.get(period, year, month),
};
