"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { Loaded } from "./hooks";
import { useAction } from "./hooks";

const VARIANTS = {
  primary: "bg-brand text-white hover:bg-brand-dark",
  secondary: "border border-line bg-surface text-ink hover:border-brand",
  danger: "bg-danger text-white hover:brightness-90",
  quiet: "text-brand underline-offset-4 hover:underline",
};
type Variant = keyof typeof VARIANTS;
const buttonClass = (variant: Variant, extra = "") =>
  `inline-flex min-h-10 items-center justify-center whitespace-nowrap rounded-md px-4 py-2 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${VARIANTS[variant]} ${extra}`;

export function Button({ variant = "primary", className, ...props }: React.ComponentProps<"button"> & { variant?: Variant }) {
  return <button type="button" {...props} className={buttonClass(variant, className)} />;
}
export function LinkButton({ variant = "primary", className, ...props }: React.ComponentProps<typeof Link> & { variant?: Variant }) {
  return <Link {...props} className={buttonClass(variant, className as string)} />;
}

export function PageHeader({ title, note, children }: { title: string; note?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{title}</h1>
        {note && <p className="mt-1 text-muted">{note}</p>}
      </div>
      {children}
    </div>
  );
}

export function Card({ className = "", ...props }: React.ComponentProps<"section">) {
  return <section {...props} className={`rounded-lg border border-line bg-surface p-5 ${className}`} />;
}
export function TableCard({ children }: { children: React.ReactNode }) {
  return <div className="relative overflow-x-auto rounded-lg border border-line bg-surface"><table className="table">{children}</table></div>;
}

export function Empty({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="rounded-lg border border-dashed border-line px-6 py-12 text-center">
      <p className="font-medium">{title}</p>
      {children && <div className="mt-2 text-sm text-muted">{children}</div>}
    </div>
  );
}

/** Loading and error states for useLoad, then the content. */
export function Load<T>({ from, children }: { from: Loaded<T>; children: (data: T) => React.ReactNode }) {
  if (from.data !== undefined) return <>{children(from.data)}</>;
  if (from.error)
    return (
      <div role="alert" className="rounded-lg border border-danger/40 bg-surface p-5">
        <p>{from.error}</p>
        <Button variant="secondary" className="mt-3" onClick={from.reload}>Try again</Button>
      </div>
    );
  return <p role="status" className="py-12 text-center text-muted">Loading…</p>;
}

const TONES: Record<string, string> = {
  Pending: "bg-[#fdf0d2] text-[#6b4a00]",
  Confirmed: "bg-[#dfe9f8] text-[#1c4377]", Processing: "bg-[#dfe9f8] text-[#1c4377]", Shipped: "bg-[#dfe9f8] text-[#1c4377]",
  Delivered: "bg-tint text-brand-dark", Paid: "bg-tint text-brand-dark",
  Rejected: "bg-[#f9e1de] text-[#85231c]", Failed: "bg-[#f9e1de] text-[#85231c]",
};
export function Status({ value }: { value: string }) {
  return <span className={`inline-block rounded px-2 py-0.5 text-xs font-medium ${TONES[value] ?? "bg-line text-ink"}`}>{value}</span>;
}

export function Stat({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="bg-surface p-4">
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="mt-1 text-xl font-semibold tabular-nums">{value}</dd>
    </div>
  );
}
export function Stats({ children }: { children: React.ReactNode }) {
  return <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-line bg-line md:grid-cols-4">{children}</dl>;
}

export function Dialog({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);
  return (
    <dialog ref={ref} aria-label={title} onCancel={(e) => { e.preventDefault(); onClose(); }}
      className="m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-lg overflow-y-auto rounded-lg bg-surface p-6 text-ink backdrop:bg-ink/50">
      <h2 className="mb-4 text-lg font-semibold">{title}</h2>
      {children}
    </dialog>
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
      <Button variant={variant} onClick={() => setOpen(true)}>{label}</Button>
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
