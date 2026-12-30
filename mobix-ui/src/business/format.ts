const whole = new Intl.NumberFormat("en", { maximumFractionDigits: 0 });
const cents = new Intl.NumberFormat("en", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const date = new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short" });

/** "৳142,000", with paisa only when there are any. Every price in the app goes through here. */
export const formatPrice = (value: number) => `৳${(Number.isInteger(value) ? whole : cents).format(value)}`;
/** The dashboard's name for the same helper. */
export const formatMoney = formatPrice;

/** One price, or "From …" when the versions of a product cost different amounts. */
export const formatPriceRange = (min: number, max: number) => (min === max ? formatPrice(min) : `From ${formatPrice(min)}`);

/** "Black, 8GB RAM, 256GB" */
export const variantLabel = (v: { color: string; ram: string | null; storage: string | null }) =>
  [v.color, v.ram && `${v.ram} RAM`, v.storage].filter(Boolean).join(", ");

/** The API stores UTC but SQL Server drops the marker, so add it back before converting to local time. */
export function formatDate(value: string) {
  return date.format(new Date(/(Z|[+-]\d\d:\d\d)$/.test(value) ? value : `${value}Z`));
}
