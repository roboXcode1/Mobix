const whole = new Intl.NumberFormat("en", { maximumFractionDigits: 0 });
const cents = new Intl.NumberFormat("en", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
/** Every date and day in the app is the showrooms' own, wherever the browser is. The API divides days the same way. */
const timeZone = "Asia/Dhaka";
const date = new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short", timeZone });

/** "৳142,000", with paisa only when there are any. Every price in the app goes through here. */
export const formatPrice = (value: number) => `৳${(Number.isInteger(value) ? whole : cents).format(value)}`;
/** The dashboard's name for the same helper. */
export const formatMoney = formatPrice;

/** One price, or "From …" when the versions of a product cost different amounts. */
export const formatPriceRange = (min: number, max: number) => (min === max ? formatPrice(min) : `From ${formatPrice(min)}`);

/** "Black, 8GB RAM, 256GB" */
export const variantLabel = (v: { color: string; ram: string | null; storage: string | null }) =>
  [v.color, v.ram && `${v.ram} RAM`, v.storage].filter(Boolean).join(", ");

/** When a payment was made. Payments from before dates were kept have none. */
export const paidDate = (p: { status: string; paidAt: string | null }) =>
  p.paidAt ? formatDate(p.paidAt) : p.status === "Paid" || p.status === "Refunded" ? "Date not recorded" : "Not paid";

/** The API stores UTC but SQL Server drops the marker, so add it back before converting to showroom time. */
const parse = (value: string) => new Date(/(Z|[+-]\d\d:\d\d)$/.test(value) ? value : `${value}Z`);
export const formatDate = (value: string) => date.format(parse(value));
/** The showroom's day as "2026-12-31", the format date inputs use. */
export const dayOf = (value: string) => parse(value).toLocaleDateString("en-CA", { timeZone });

/** Who made a sale. Never blank, even when the API sends nothing. */
export const soldBy = (o: { soldBy?: string | null; employeeName: string | null; customerId: string | null; shippingAddress: string | null }) =>
  o.soldBy || o.employeeName || (o.customerId && o.shippingAddress ? "Online" : "Not recorded");
