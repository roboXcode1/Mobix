import { stockLevel } from "@/business/rules";
import { Badge } from "./ui";

export const STOCK = {
  in: { label: "In stock", tone: "success" },
  low: { label: "Low stock", tone: "warning" },
  out: { label: "Out of stock", tone: "danger" },
} as const;

export function StockBadge({ quantity }: { quantity: number }) {
  const { label, tone } = STOCK[stockLevel(quantity)];
  return <Badge tone={tone} className="whitespace-nowrap">{label}</Badge>;
}
