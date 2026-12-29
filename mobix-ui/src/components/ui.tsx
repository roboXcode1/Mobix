"use client";
import { motion } from "framer-motion";
import {
  Boxes, ChevronRight, CircleAlert, Clock, Inbox, LoaderCircle, PackageCheck, Pencil, Plus, ShoppingBag, ShoppingCart,
  Trash2, TriangleAlert, Users, Wallet, type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { createElement, useEffect, useRef, useState } from "react";
import type { Loaded } from "./hooks";
import { useAction } from "./hooks";

const VARIANTS = {
  primary: "bg-brand text-white shadow-sm shadow-brand/30 hover:bg-brand-dark",
  secondary: "border border-line bg-surface text-ink hover:border-brand hover:text-brand",
  danger: "bg-danger text-white hover:brightness-90",
  quiet: "text-brand underline-offset-4 hover:underline",
};
type Variant = keyof typeof VARIANTS;
const buttonClass = (variant: Variant, extra = "") =>
  `inline-flex min-h-10 items-center justify-center gap-2 whitespace-nowrap rounded-xl px-4 py-2 text-sm font-semibold transition duration-200 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-50 disabled:active:scale-100 ${VARIANTS[variant]} ${extra}`;

export function Button({ variant = "primary", className, ...props }: React.ComponentProps<"button"> & { variant?: Variant }) {
  return <button type="button" {...props} className={buttonClass(variant, className)} />;
}
export function LinkButton({ variant = "primary", className, ...props }: React.ComponentProps<typeof Link> & { variant?: Variant }) {
  return <Link {...props} className={buttonClass(variant, className as string)} />;
}

/** The icon that goes with an action button, judged by its wording. */
export function ActionIcon({ label }: { label: string }) {
  const Icon = /^add/i.test(label) ? Plus : /^(edit|rename|change)/i.test(label) ? Pencil : /^(delete|remove|empty)/i.test(label) ? Trash2 : null;
  return Icon ? <Icon className="size-4" aria-hidden="true" /> : null;
}

export function PageHeader({ title, note, children }: { title: string; note?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <h1 className="text-2xl font-bold tracking-tight break-words text-navy sm:text-3xl">{title}</h1>
        {note && <p className="mt-1.5 text-sm text-muted sm:text-base">{note}</p>}
      </div>
      {children}
    </div>
  );
}

export function Breadcrumbs({ href, parent, current }: { href: string; parent: string; current: string }) {
  return (
    <nav aria-label="Breadcrumb" className="mb-5 flex items-center gap-1.5 text-sm">
      <Link href={href} className="font-medium text-brand hover:underline">{parent}</Link>
      <ChevronRight className="size-4 text-muted" aria-hidden="true" />
      <span aria-current="page" className="truncate text-muted">{current}</span>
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

export function Empty({ title, icon: Icon = Inbox, children }: { title: string; icon?: LucideIcon; children?: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-dashed border-line bg-surface px-6 py-14 text-center">
      <span className="mx-auto mb-4 flex size-14 items-center justify-center rounded-2xl bg-tint text-brand"><Icon className="size-7" strokeWidth={1.6} aria-hidden="true" /></span>
      <p className="font-semibold text-navy">{title}</p>
      {children && <div className="mt-2 text-sm text-muted">{children}</div>}
    </div>
  );
}

export function Loading() {
  return (
    <div role="status" className="flex flex-col items-center gap-3 py-16 text-muted">
      <LoaderCircle className="size-8 animate-spin text-brand" aria-hidden="true" />
      <span className="text-sm">Loading…</span>
    </div>
  );
}

/** Loading and error states for useLoad, then the content. */
export function Load<T>({ from, children }: { from: Loaded<T>; children: (data: T) => React.ReactNode }) {
  if (from.data !== undefined) return <>{children(from.data)}</>;
  if (from.error)
    return (
      <div role="alert" className="flex flex-wrap items-center gap-4 rounded-2xl border border-danger/25 bg-danger-tint p-5">
        <CircleAlert className="size-6 shrink-0 text-danger" aria-hidden="true" />
        <p className="min-w-48 flex-1">{from.error}</p>
        <Button variant="secondary" onClick={from.reload}>Try again</Button>
      </div>
    );
  return <Loading />;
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
  /employee/i.test(label) ? Users : /low/i.test(label) ? TriangleAlert : /pending/i.test(label) ? Clock :
  /sales/i.test(label) ? Wallet : /delivered/i.test(label) ? PackageCheck : /cart/i.test(label) ? ShoppingCart :
  /order/i.test(label) ? ShoppingBag : Boxes;

export function Stat({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} whileHover={{ y: -3 }} className="rounded-2xl border border-line bg-surface p-4 shadow-card sm:p-5">
      <dt className="flex items-start justify-between gap-2 text-sm text-muted">{label}<span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-tint text-brand">{createElement(statIcon(label), { className: "size-[1.1rem]", "aria-hidden": true })}</span></dt>
      <dd className="mt-2 text-2xl font-bold break-words text-navy tabular-nums">{value}</dd>
    </motion.div>
  );
}
export function Stats({ children }: { children: React.ReactNode }) {
  return <dl className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">{children}</dl>;
}

export function Dialog({ title, onClose, wide, children }: { title: string; onClose: () => void; wide?: boolean; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);
  return (
    <motion.dialog ref={ref} aria-label={title} onCancel={(e: React.SyntheticEvent) => { e.preventDefault(); e.stopPropagation(); onClose(); }}
      initial={{ opacity: 0, scale: 0.96, y: 10 }} animate={{ opacity: 1, scale: 1, y: 0 }} transition={{ duration: 0.2 }}
      className={`m-auto max-h-[90dvh] w-[calc(100%-2rem)] ${wide ? "max-w-2xl" : "max-w-lg"} overflow-y-auto rounded-2xl bg-surface p-6 text-ink shadow-lift backdrop:bg-navy/60 backdrop:backdrop-blur-sm`}>
      <h2 className="mb-4 text-lg font-bold text-navy">{title}</h2>
      {children}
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
