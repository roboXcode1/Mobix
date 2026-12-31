"use client";
import { Bar, BarChart, CartesianGrid, LabelList, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatMoney } from "@/business/format";
import type { Report } from "@/business/models";
import { axisName, reportName, rowName, today } from "@/business/services/reportService";

const BRAND = "var(--color-brand)";
const EARLIER = "#7c879d";
const LINE = "var(--color-line)";
const TICK = { fill: "var(--color-muted)", fontSize: 12 };
const compact = new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 });
const moneyTick = (value: number) => `৳${compact.format(value)}`;

function Tip({ title, lines }: { title: string; lines: { label: string; value: string; color?: string }[] }) {
  return (
    <div className="max-w-64 rounded-xl border border-line bg-surface px-3 py-2 text-sm text-ink shadow-lift">
      <p className="font-semibold break-words whitespace-normal text-navy">{title}</p>
      {lines.map((l) => (
        <p key={l.label} className="mt-0.5 flex items-center gap-2">
          {l.color && <span className="h-0.5 w-3 shrink-0" style={{ background: l.color }} aria-hidden="true" />}
          <span className="text-muted">{l.label}</span><span className="ml-auto font-medium tabular-nums">{l.value}</span>
        </p>
      ))}
    </div>
  );
}

const trendOf = (report: Report) => report.rows.map((r) => ({ tick: axisName(report.period, r.start), name: rowName(report.period, r.start), sales: r.netSales }));
type TrendPoint = ReturnType<typeof trendOf>[number];
const trendTip = (point?: TrendPoint) => (point ? <Tip title={point.name} lines={[{ label: "Net sales", value: formatMoney(point.sales) }]} /> : null);

/** Net sales for every day or month, also the empty ones. */
export function SalesTrend({ report }: { report: Report }) {
  return (
    <ResponsiveContainer width="100%" height={260}>
      <BarChart data={trendOf(report)} margin={{ top: 8, right: 4, bottom: 0, left: 0 }}>
        <CartesianGrid vertical={false} stroke={LINE} />
        <XAxis dataKey="tick" tick={TICK} tickLine={false} axisLine={{ stroke: LINE }} minTickGap={8} />
        <YAxis tick={TICK} tickLine={false} axisLine={false} tickFormatter={moneyTick} width={52} />
        <Tooltip cursor={{ fill: "var(--color-tint)" }} content={({ payload }) => trendTip(payload?.[0]?.payload)} />
        <Bar dataKey="sales" name="Net sales" fill={BRAND} radius={[4, 4, 0, 0]} maxBarSize={24} isAnimationActive={false} />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function MiniTrend({ report }: { report: Report }) {
  return (
    <ResponsiveContainer width="100%" height={64}>
      <BarChart data={trendOf(report)} margin={{ top: 4, right: 0, bottom: 0, left: 0 }}>
        <XAxis dataKey="tick" hide />
        <Tooltip cursor={{ fill: "var(--color-tint)" }} content={({ payload }) => trendTip(payload?.[0]?.payload)} />
        <Bar dataKey="sales" name="Net sales" fill={BRAND} radius={[2, 2, 0, 0]} maxBarSize={12} minPointSize={1} isAnimationActive={false} />
      </BarChart>
    </ResponsiveContainer>
  );
}

/** Both periods from their first day or month on. Days that haven't come yet are left out of the line. */
export function PeriodComparison({ report }: { report: Report }) {
  const annual = report.period === "annual";
  const now = reportName(report.period, report.start);
  const before = reportName(report.period, report.previousStart);
  const until = today();
  const data = Array.from({ length: Math.max(report.rows.length, report.previousNetSales.length) }, (_, i) => {
    const row = report.rows[i];
    return { tick: annual ? axisName("annual", row.start) : String(i + 1), now: row && row.start <= until ? row.netSales : null, before: report.previousNetSales[i] ?? null };
  });
  return (
    <ResponsiveContainer width="100%" height={260}>
      <LineChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
        <CartesianGrid vertical={false} stroke={LINE} />
        <XAxis dataKey="tick" tick={TICK} tickLine={false} axisLine={{ stroke: LINE }} minTickGap={8} />
        <YAxis tick={TICK} tickLine={false} axisLine={false} tickFormatter={moneyTick} width={52} />
        <Tooltip cursor={{ stroke: EARLIER }} content={({ payload, label }) => payload?.length ? (
          <Tip title={annual ? String(label) : `Day ${label}`} lines={payload.map((p) => ({ label: String(p.name), value: formatMoney(Number(p.value)), color: p.color }))} />
        ) : null} />
        <Legend iconType="plainline" formatter={(value) => <span className="text-sm text-ink">{value}</span>} />
        <Line dataKey="now" name={now} stroke={BRAND} strokeWidth={2} dot={report.rows.length <= 12} activeDot={{ r: 4 }} isAnimationActive={false} />
        <Line dataKey="before" name={before} stroke={EARLIER} strokeWidth={2} strokeDasharray="6 4" dot={false} activeDot={{ r: 4 }} isAnimationActive={false} />
      </LineChart>
    </ResponsiveContainer>
  );
}

export interface Ranked { key: string | number; name: string; value: number; label: string; details: { label: string; value: string }[] }

/** Horizontal bars with the name and value written above each, so that long names fit on a phone. */
export function RankedBars({ items }: { items: Ranked[] }) {
  return (
    <ResponsiveContainer width="100%" height={items.length * 52 + 4}>
      <BarChart layout="vertical" data={items} margin={{ top: 20, right: 0, bottom: 0, left: 0 }} barSize={12}>
        <XAxis type="number" hide domain={[0, "dataMax"]} />
        <YAxis type="category" dataKey="key" hide />
        <Tooltip cursor={{ fill: "var(--color-tint)" }} content={({ payload }) => {
          const item: Ranked | undefined = payload?.[0]?.payload;
          return item ? <Tip title={item.name} lines={item.details} /> : null;
        }} />
        <Bar dataKey="value" fill={BRAND} radius={[0, 4, 4, 0]} minPointSize={2} isAnimationActive={false} background={{ fill: "var(--color-paper)" }}>
          <LabelList content={({ index, viewBox, parentViewBox }) => {
            const item = items[index ?? -1];
            if (!item || !viewBox || !("y" in viewBox)) return null;
            const width = parentViewBox && "width" in parentViewBox ? Number(parentViewBox.width) : 300;
            // About 7px a letter, leaving room for the value.
            const room = Math.max(8, Math.floor(width / 7) - item.label.length - 2);
            const y = Number(viewBox.y) - 7;
            return (
              <g fontSize={13}>
                <text x={0} y={y} fill="var(--color-ink)">{item.name.length > room ? `${item.name.slice(0, room - 1)}…` : item.name}</text>
                <text x="100%" y={y} textAnchor="end" fontWeight={600} fill="var(--color-navy)">{item.label}</text>
              </g>
            );
          }} />
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
