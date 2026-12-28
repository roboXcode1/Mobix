const CURRENCY = process.env.NEXT_PUBLIC_CURRENCY ?? "USD";
const money = new Intl.NumberFormat("en", { style: "currency", currency: CURRENCY, currencyDisplay: "narrowSymbol" });
const date = new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short" });

export const formatMoney = (value: number) => money.format(value);

/** The API stores UTC but SQL Server drops the marker, so add it back before converting to local time. */
export function formatDate(value: string) {
  return date.format(new Date(/(Z|[+-]\d\d:\d\d)$/.test(value) ? value : `${value}Z`));
}
