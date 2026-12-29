const CURRENCY = process.env.NEXT_PUBLIC_CURRENCY ?? "USD";
const money = new Intl.NumberFormat("en", { style: "currency", currency: CURRENCY, currencyDisplay: "narrowSymbol" });
const date = new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short" });

export const formatMoney = (value: number) => money.format(value);

/** One price, or "From …" when the versions of a product cost different amounts. */
export const formatPriceRange = (min: number, max: number) => (min === max ? formatMoney(min) : `From ${formatMoney(min)}`);

/** "Black, 8GB RAM, 256GB" */
export const variantLabel = (v: { color: string; ram: string | null; storage: string | null }) =>
  [v.color, v.ram && `${v.ram} RAM`, v.storage].filter(Boolean).join(", ");

/** The API stores UTC but SQL Server drops the marker, so add it back before converting to local time. */
export function formatDate(value: string) {
  return date.format(new Date(/(Z|[+-]\d\d:\d\d)$/.test(value) ? value : `${value}Z`));
}
