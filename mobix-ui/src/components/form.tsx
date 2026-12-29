"use client";
import { LoaderCircle } from "lucide-react";
import { useId, useState } from "react";
import { errorMessage } from "@/business/errors";
import { ImageUrlInput } from "./imageUrlInput";
import { useToast } from "./toast";
import { ActionIcon, Button, Dialog } from "./ui";

export interface FieldSpec {
  name: string;
  label: string;
  type?: "text" | "email" | "password" | "tel" | "number" | "url" | "textarea" | "select";
  value?: string | number | null;
  optional?: boolean;
  maxLength?: number;
  minLength?: number;
  min?: number;
  max?: number;
  step?: number;
  options?: { value: string | number; label: string }[];
  hint?: string;
  autoComplete?: string;
  placeholder?: string;
  /** Shows the picture a link field points to. */
  preview?: boolean;
}

/** Form values, read as text, optional text (null when blank) or number. */
export class Values {
  constructor(private data: FormData) {}
  text(name: string) {
    const value = String(this.data.get(name) ?? "");
    return /password/i.test(name) ? value : value.trim();
  }
  optional(name: string) { return this.text(name) || null; }
  number(name: string) { return Number(this.text(name)); }
}

export function Field({ spec }: { spec: FieldSpec }) {
  const id = useId();
  const { name, label, type = "text", value, optional, options, hint, preview, ...rest } = spec;
  const shared = {
    id, name, required: !optional, defaultValue: value ?? "", className: "control",
    "aria-describedby": hint ? `${id}-hint` : undefined,
  };
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold">
        {label}{optional && <span className="font-normal text-muted"> (optional)</span>}
      </label>
      {type === "select" ? (
        <select {...shared}>
          <option value="" disabled>Choose…</option>
          {options?.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      ) : type === "textarea" ? (
        <textarea {...shared} rows={3} maxLength={rest.maxLength} />
      ) : preview ? (
        <ImageUrlInput {...shared} {...rest} />
      ) : (
        <input {...shared} {...rest} type={type} />
      )}
      {hint && <p id={`${id}-hint`} className="mt-1 text-sm text-muted">{hint}</p>}
    </div>
  );
}

export function Form({ fields, submit, onSubmit, success, onCancel, resetOnDone }: {
  fields: FieldSpec[]; submit: string; onSubmit: (values: Values) => Promise<unknown>;
  success?: string; onCancel?: () => void; resetOnDone?: boolean;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const toast = useToast();
  return (
    <form className="space-y-4" onSubmit={async (event) => {
      event.preventDefault();
      if (busy) return;
      const form = event.currentTarget;
      setBusy(true);
      setError("");
      try {
        await onSubmit(new Values(new FormData(form)));
        if (success) toast(success);
        if (resetOnDone) form.reset();
      } catch (e) {
        setError(errorMessage(e));
      } finally {
        setBusy(false);
      }
    }}>
      {fields.map((spec) => <Field key={spec.name} spec={spec} />)}
      {error && <p role="alert" className="rounded-xl bg-danger-tint px-3.5 py-2.5 text-sm font-medium text-danger">{error}</p>}
      <div className="flex justify-end gap-2">
        {onCancel && <Button variant="secondary" onClick={onCancel}>Cancel</Button>}
        <Button type="submit" disabled={busy} className={onCancel ? "" : "w-full"}>{busy ? <><LoaderCircle className="size-4 animate-spin" aria-hidden="true" />Working…</> : submit}</Button>
      </div>
    </form>
  );
}

/** A button that opens a form in a dialog. */
export function FormButton({ label, title, variant, onDone, onSubmit, ...form }: {
  label: string; title: string; variant?: "primary" | "secondary" | "quiet"; onDone: () => void;
  fields: FieldSpec[]; submit: string; success: string; onSubmit: (values: Values) => Promise<unknown>;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant={variant} onClick={() => setOpen(true)}><ActionIcon label={label} />{label}</Button>
      {open && (
        <Dialog title={title} onClose={() => setOpen(false)}>
          <div className="whitespace-normal text-left">
            <Form {...form} onCancel={() => setOpen(false)} onSubmit={async (values) => {
              await onSubmit(values);
              setOpen(false);
              onDone();
            }} />
          </div>
        </Dialog>
      )}
    </>
  );
}
