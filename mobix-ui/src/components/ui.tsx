"use client";
import { motion } from "framer-motion";
import {
  Boxes, Calculator, ChevronRight, CircleAlert, CircleX, Clock, Inbox, LoaderCircle, PackageCheck, Pencil, Plus, Search, ShoppingBag, ShoppingCart,
  Trash2, TriangleAlert, Undo2, Users, Wallet, X, type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { createElement, useEffect, useRef, useState } from "react";
import type { Loaded } from "./hooks";
import { useAction } from "./hooks";

const VARIANTS = {
  primary: "bg-brand text-white hover:bg-brand-dark",
  secondary: "border border-line bg-surface text-ink hover:border-brand hover:text-brand",
  danger: "bg-danger text-white hover:brightness-90",
  ghost: "text-ink hover:bg-tint hover:text-brand",
  quiet: "text-brand underline-offset-4 hover:underline",
};
type Variant = keyof typeof VARIANTS;
const buttonClass = (variant: Variant, extra = "") =>
  `inline-flex min-h-11 items-center justify-center gap-2 whitespace-nowrap rounded-xl px-4 py-2 text-sm font-semibold transition duration-200 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-50 disabled:active:scale-100 ${VARIANTS[variant]} ${extra}`;

export function Button({ variant = "primary", className, ...props }: React.ComponentProps<"button"> & { variant?: Variant }) {
  return <button type="button" {...props} className={buttonClass(variant, className)} />;
}
export function LinkButton({ variant = "primary", className, ...props }: React.ComponentProps<typeof Link> & { variant?: Variant }) {
  return <Link {...props} className={buttonClass(variant, className as string)} />;
}

export function Input({ className = "", ...props }: React.ComponentProps<"input">) {
  return <input {...props} className={`control ${className}`} />;
}

/** The first thing the keyboard reaches: jumps past the menus. */
export function SkipLink() {
  return <a href="#main" className="sr-only z-50 rounded-xl bg-brand px-4 py-3 text-sm font-semibold text-white focus:not-sr-only focus:absolute focus:top-2 focus:left-2">Skip to content</a>;
}

/** Filters a list while typing. */
export function SearchInput({ className = "", label, ...props }: Omit<React.ComponentProps<"input">, "type"> & { label: string }) {
  return (
    <div className={`relative ${className}`}>
      <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted" aria-hidden="true" />
      <Input {...props} type="search" aria-label={label} autoComplete="off" className="!pl-10" />
    </div>
  );
}

const BADGE_TONES = { neutral: "bg-line text-ink", brand: "bg-tint text-brand-dark", success: "bg-success-tint text-success", warning: "bg-warning-tint text-warning", danger: "bg-danger-tint text-danger" };
export function Badge({ tone = "neutral", className = "", children }: { tone?: keyof typeof BADGE_TONES; className?: string; children: React.ReactNode }) {
  return <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${BADGE_TONES[tone]} ${className}`}>{children}</span>;
}

/** A shop heading with an optional note and link beside it. Use `as="h1"` for the page title. */
export function SectionHeader({ title, note, as: Heading = "h2", children }: { title: string; note?: React.ReactNode; as?: "h1" | "h2"; children?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-x-4 gap-y-3">
      <div className="min-w-0">
        <Heading className="section-title break-words">{title}</Heading>
        {note && <p className="mt-1 text-muted">{note}</p>}
      </div>
      {children}
    </div>
  );
}

export function Skeleton({ className = "" }: { className?: string }) {
  return <div aria-hidden="true" className={`animate-pulse rounded-lg bg-line/70 ${className}`} />;
}
/** Announces loading once for a whole group of skeletons. */
export function SkeletonGroup({ className, children }: { className?: string; children: React.ReactNode }) {
  return <div role="status" className={className}><span className="sr-only">Loading…</span>{children}</div>;
}

/** The icon that goes with an action button, judged by its wording. */
export function ActionIcon({ label }: { label: string }) {
  const Icon = /^add/i.test(label) ? Plus : /^(edit|rename|change)/i.test(label) ? Pencil : /^(delete|remove|empty)/i.test(label) ? Trash2 : null;
  return Icon ? <Icon className="size-4" aria-hidden="true" /> : null;
}

/** Staff pages leave out the title: their top bar has it. */
export function PageHeader({ title, note, children }: { title?: string; note?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className={`mb-7 flex flex-wrap justify-between gap-4 ${title ? "items-end" : "items-center"}`}>
      <div className="min-w-0">
        {title && <h1 className="text-2xl font-bold tracking-tight break-words text-navy sm:text-3xl">{title}</h1>}
        {note && <p className={`text-sm text-muted sm:text-base ${title ? "mt-1.5" : ""}`}>{note}</p>}
      </div>
      {children}
    </div>
  );
}

export function Breadcrumbs({ href, parent, middle, current }: { href: string; parent: string; middle?: { href: string; label: string }; current: string }) {
  const crumbs = [{ href, label: parent }, ...(middle ? [middle] : [])];
  return (
    <nav aria-label="Breadcrumb" className="mb-5">
      <ol className="flex min-w-0 items-center gap-1.5 text-sm">
        {crumbs.map((c) => (
          <li key={c.href} className="flex min-w-0 shrink-0 items-center gap-1.5">
            <Link href={c.href} className="max-w-40 truncate font-medium text-brand hover:underline">{c.label}</Link>
            <ChevronRight className="size-4 shrink-0 text-muted" aria-hidden="true" />
          </li>
        ))}
        <li aria-current="page" className="truncate text-muted">{current}</li>
      </ol>
    </nav>
  );
}

export function Card({ className = "", ...props }: React.ComponentProps<"section">) {
  return <section {...props} className={`rounded-2xl border border-line bg-surface p-5 shadow-card sm:p-6 ${className}`} />;
}
export function CardTitle({ icon: Icon, children }: { icon: LucideIcon; children: React.ReactNode }) {
  return (
    <h2 className="mb-4 flex items-center gap-2.5 font-semibold text-navy">
      <span className="flex size-9 items-center justify-center rounded-xl bg-tint text-brand"><Icon className="size-[1.1rem]" aria-hidden="true" /></span>
      {children}
    </h2>
  );
}
export function TableCard({ children }: { children: React.ReactNode }) {
  return <div className="relative overflow-x-auto rounded-2xl border border-line bg-surface shadow-card"><table className="table">{children}</table></div>;
}

export function EmptyState({ title, icon: Icon = Inbox, children }: { title: string; icon?: LucideIcon; children?: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-dashed border-line bg-surface px-6 py-14 text-center">
      <span className="mx-auto mb-4 flex size-14 items-center justify-center rounded-2xl bg-tint text-brand"><Icon className="size-7" strokeWidth={1.6} aria-hidden="true" /></span>
      <p className="font-semibold text-navy">{title}</p>
      {children && <div className="mt-2 text-sm text-muted">{children}</div>}
    </div>
  );
}

/** The dashboard's name for the same thing. */
export { EmptyState as Empty };

export function Loading() {
  return (
    <div role="status" className="flex flex-col items-center gap-3 py-16 text-muted">
      <LoaderCircle className="size-8 animate-spin text-brand" aria-hidden="true" />
      <span className="text-sm">Loading…</span>
    </div>
  );
}

/** Loading and error states for useLoad, then the content. */
export function Load<T>({ from, skeleton, children }: { from: Loaded<T>; skeleton?: React.ReactNode; children: (data: T) => React.ReactNode }) {
  if (from.data !== undefined) return <>{children(from.data)}</>;
  if (from.error)
    return (
      <div role="alert" className="flex flex-wrap items-center gap-4 rounded-2xl border border-danger/25 bg-danger-tint p-5">
        <CircleAlert className="size-6 shrink-0 text-danger" aria-hidden="true" />
        <p className="min-w-48 flex-1">{from.error}</p>
        <Button variant="secondary" onClick={from.reload}>Try again</Button>
      </div>
    );
  return <>{skeleton ?? <Loading />}</>;
}

const BLUE = "bg-tint text-brand-dark";
const GREEN = "bg-success-tint text-success";
const RED = "bg-danger-tint text-danger";
const TONES: Record<string, string> = {
  Pending: "bg-warning-tint text-warning", "Part paid": "bg-warning-tint text-warning",
  Confirmed: BLUE, Processing: BLUE, Shipped: BLUE,
  Delivered: GREEN, Paid: GREEN,
  Rejected: RED, Failed: RED,
};
export function Status({ value }: { value: string }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${TONES[value] ?? "bg-line text-ink"}`}>
      <span className="size-1.5 rounded-full bg-current" aria-hidden="true" />{value}
    </span>
  );
}

const statIcon = (label: string): LucideIcon =>
  /refund/i.test(label) ? Undo2 : /cancel/i.test(label) ? CircleX : /average/i.test(label) ? Calculator :
  /employee/i.test(label) ? Users : /low/i.test(label) ? TriangleAlert : /pending/i.test(label) ? Clock :
  /sales/i.test(label) ? Wallet : /delivered/i.test(label) ? PackageCheck : /cart/i.test(label) ? ShoppingCart :
  /order/i.test(label) ? ShoppingBag : Boxes;

export function Stat({ label, value, note }: { label: string; value: React.ReactNode; note?: React.ReactNode }) {
  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} whileHover={{ y: -3 }} className="rounded-2xl border border-line bg-surface p-4 shadow-card sm:p-5">
      <dt className="flex items-start justify-between gap-2 text-sm text-muted">{label}<span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-tint text-brand">{createElement(statIcon(label), { className: "size-[1.1rem]", "aria-hidden": true })}</span></dt>
      <dd className="mt-2 text-2xl font-bold break-words text-navy tabular-nums">{value}</dd>
      {note && <dd className="mt-1.5 text-xs text-muted sm:text-sm">{note}</dd>}
    </motion.div>
  );
}
export function Stats({ children }: { children: React.ReactNode }) {
  return <dl className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">{children}</dl>;
}

export function Dialog({ title, onClose, wide, pinned, children }: { title: string; onClose: () => void; wide?: boolean; /** Keeps the title in view while the content scrolls. */ pinned?: boolean; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);
  return (
    <motion.dialog ref={ref} aria-label={title} onCancel={(e: React.SyntheticEvent) => { e.preventDefault(); e.stopPropagation(); onClose(); }}
      initial={{ opacity: 0, scale: 0.96, y: 10 }} animate={{ opacity: 1, scale: 1, y: 0 }} transition={{ duration: 0.2 }}
      className={`m-auto max-h-[90dvh] w-[calc(100%-2rem)] ${wide ? "max-w-2xl" : "max-w-lg"} ${pinned ? "scroll-py-24" : ""} overflow-y-auto rounded-2xl bg-surface p-6 text-ink shadow-lift backdrop:bg-navy/60 backdrop:backdrop-blur-sm`}>
      <h2 className={`text-lg font-bold break-words text-navy ${pinned ? "sticky -top-6 z-10 -mx-6 -mt-6 mb-5 border-b border-line bg-surface px-6 py-4" : "mb-4"}`}>{title}</h2>
      {children}
    </motion.dialog>
  );
}

const SHEET_SIDES = {
  left: { away: { x: "-100%" }, place: "inset-y-0 left-0 right-auto h-dvh max-h-none w-[min(20rem,88vw)]", height: "h-full" },
  right: { away: { x: "100%" }, place: "inset-y-0 right-0 left-auto h-dvh max-h-none w-[min(22rem,88vw)]", height: "h-full" },
  bottom: { away: { y: "100%" }, place: "inset-x-0 top-auto bottom-0 max-h-[85dvh] w-full rounded-t-3xl", height: "max-h-[85dvh]" },
};
/** A panel that slides in from an edge of a small screen. The native dialog traps focus and closes on Esc. */
export function Sheet({ title, side, onClose, footer, children }: { title: string; side: keyof typeof SHEET_SIDES; onClose: () => void; footer?: React.ReactNode; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);
  const { away, place, height } = SHEET_SIDES[side];
  return (
    <motion.dialog ref={ref} aria-label={title} initial={away} animate={{ x: 0, y: 0 }} transition={{ duration: 0.2, ease: "easeOut" }}
      onCancel={(e: React.SyntheticEvent) => { e.preventDefault(); onClose(); }}
      onClick={(e: React.MouseEvent) => { if (e.target === e.currentTarget) onClose(); }}
      className={`sheet fixed m-0 max-w-none overflow-hidden bg-surface p-0 text-ink backdrop:bg-navy/50 ${place}`}>
      <div className={`flex flex-col ${height}`}>
        <div className="flex items-center justify-between border-b border-line py-2 pr-2 pl-5">
          <h2 className="font-semibold text-navy">{title}</h2>
          <Button variant="ghost" aria-label="Close" className="!px-3" onClick={onClose}><X className="size-5" aria-hidden="true" /></Button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4">{children}</div>
        {footer && <div className="border-t border-line p-4">{footer}</div>}
      </div>
    </motion.dialog>
  );
}

/** A button that asks before acting. */
export function ConfirmButton({ label, title, message, confirm, variant = "secondary", danger, action, success, onDone }: {
  label: string; title: string; message: React.ReactNode; confirm: string; variant?: Variant; danger?: boolean;
  action: () => Promise<unknown>; success: string; onDone?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const { busy, run } = useAction();
  return (
    <>
      <Button variant={variant} onClick={() => setOpen(true)}><ActionIcon label={label} />{label}</Button>
      {open && (
        <Dialog title={title} onClose={() => setOpen(false)}>
          <div className="whitespace-normal text-left text-sm text-muted">{message}</div>
          <div className="mt-6 flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setOpen(false)}>Go back</Button>
            <Button variant={danger ? "danger" : "primary"} disabled={busy} onClick={async () => {
              const ok = await run(action, success);
              setOpen(false);
              if (ok) onDone?.();
            }}>{confirm}</Button>
          </div>
        </Dialog>
      )}
    </>
  );
}
