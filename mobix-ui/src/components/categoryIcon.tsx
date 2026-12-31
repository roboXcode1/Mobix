import {
  Cable, Camera, Cpu, Gamepad2, Headphones, Laptop, Monitor, Package, Printer, Router, Smartphone, Speaker, Tablet, Tv, Watch, type LucideIcon,
} from "lucide-react";
import { createElement } from "react";

// Checked in order, so "Headphones" and "Phone accessories" are matched before plain "phone".
const ICONS: [RegExp, LucideIcon][] = [
  [/head ?(phone|set)|ear ?(phone|bud|pod)|audio/i, Headphones],
  [/speaker|sound/i, Speaker],
  [/accessor|cable|charger|adapter|power ?bank/i, Cable],
  [/tablet|ipad/i, Tablet],
  [/laptop|notebook|macbook/i, Laptop],
  [/watch|wearable|band/i, Watch],
  [/phone|mobile/i, Smartphone],
  [/tv|television/i, Tv],
  [/monitor|display|desktop|computer/i, Monitor],
  [/camera|photo/i, Camera],
  [/gam(e|ing)|console/i, Gamepad2],
  [/router|network|wi-?fi/i, Router],
  [/print/i, Printer],
  [/gadget|component|processor/i, Cpu],
];

/** An icon guessed from the category's name, or a plain box. */
export function CategoryIcon({ name, className }: { name: string | null; className?: string }) {
  const icon = ICONS.find(([pattern]) => pattern.test(name ?? ""))?.[1] ?? Package;
  return createElement(icon, { className, strokeWidth: 1.5, "aria-hidden": true });
}
