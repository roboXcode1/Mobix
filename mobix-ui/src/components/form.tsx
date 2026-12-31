"use client";
import { Eye, EyeOff, LoaderCircle } from "lucide-react";
import { useId, useState } from "react";
import { errorMessage } from "@/business/errors";
import { ImageUrlInput } from "./imageUrlInput";
import { useToast } from "./toast";
import { ActionIcon, Button, Dialog, Input } from "./ui";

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
  /** A picture: a link, or an upload sent as `${name}File`. Shows a preview. */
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
  file(name: string) {
    const file = this.data.get(name);
    return file instanceof File && file.size > 0 ? file : null;
  }
  number(name: string) { return Number(this.text(name)); }
}

function PasswordInput({ className = "", ...props }: React.ComponentProps<"input">) {
  const [shown, setShown] = useState(false);
  const Icon = shown ? EyeOff : Eye;
  return (
    <div className="relative">
      <Input {...props} type={shown ? "text" : "password"} className={`!pr-12 ${className}`} />
      <button type="button" aria-label={shown ? "Hide password" : "Show password"} onClick={() => setShown(!shown)}
        className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-xl text-muted hover:text-brand">
        <Icon className="size-4" aria-hidden="true" />
      </button>
    </div>
  );
}

/** What's wrong with one input, in words. Uses the browser's own checks. */
function problem(input: HTMLInputElement, { label, type, minLength }: FieldSpec) {
  const { validity } = input;
  // Browsers judge length only after typing, so check it here too.
  if (validity.valueMissing || !input.value.trim() && input.required) return `Enter your ${label.toLowerCase()}.`;
  if (validity.typeMismatch && type === "email") return "Enter a full email address, like name@example.com.";
  if (minLength && input.value && input.value.length < minLength) return `Use at least ${minLength} characters.`;
  return validity.valid ? "" : input.validationMessage;
}

export function Field({ spec, error }: { spec: FieldSpec; error?: string }) {
  const id = useId();
  const { name, label, type = "text", value, optional, options, hint, preview, ...rest } = spec;
  const shared = {
    id, name, required: !optional, defaultValue: value ?? "", className: "control",
    "aria-invalid": error ? true : undefined,
    "aria-describedby": error ? `${id}-error` : hint ? `${id}-hint` : undefined,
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
      ) : type === "password" ? (
        <PasswordInput {...shared} {...rest} />
      ) : (
        <input {...shared} {...rest} type={type} />
      )}
      {error ? <p id={`${id}-error`} className="mt-1 text-sm font-medium text-danger">{error}</p> : hint && <p id={`${id}-hint`} className="mt-1 text-sm text-muted">{hint}</p>}
    </div>
  );
}

export function Form({ fields, submit, onSubmit, success, onCancel, resetOnDone, inlineErrors, pinned, notice, onValues }: {
  fields: FieldSpec[]; submit: string; onSubmit: (values: Values) => Promise<unknown>;
  success?: string; onCancel?: () => void; resetOnDone?: boolean;
  /** Shows problems under each field instead of in browser pop-ups. */
  inlineErrors?: boolean;
  /** Keeps the buttons in view while a dialog scrolls. */
  pinned?: boolean;
  /** Shown above the buttons. */
  notice?: React.ReactNode;
  /** Called with the current values after every change. */
  onValues?: (values: Values) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [problems, setProblems] = useState<Record<string, string>>({});
  const toast = useToast();
  return (
    <form className="space-y-4" noValidate={inlineErrors} onChange={(event) => {
      const { name } = event.target as unknown as HTMLInputElement;
      if (problems[name]) setProblems({ ...problems, [name]: "" });
      onValues?.(new Values(new FormData(event.currentTarget)));
    }} onSubmit={async (event) => {
      event.preventDefault();
      if (busy) return;
      const form = event.currentTarget;
      if (inlineErrors) {
        const input = (name: string) => form.elements.namedItem(name) as HTMLInputElement;
        const found = Object.fromEntries(fields.map((spec) => [spec.name, problem(input(spec.name), spec)]));
        setProblems(found);
        const first = fields.find((spec) => found[spec.name]);
        if (first) return input(first.name).focus();
      }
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
      {fields.map((spec) => <Field key={spec.name} spec={spec} error={problems[spec.name]} />)}
      <div className={pinned ? "sticky -bottom-6 z-10 -mx-6 -mb-6 space-y-3 border-t border-line bg-surface px-6 py-4" : "space-y-3"}>
        {notice}
        {error && <p role="alert" className="rounded-xl bg-danger-tint px-3.5 py-2.5 text-sm font-medium text-danger">{error}</p>}
        <div className="flex justify-end gap-2">
          {onCancel && <Button variant="secondary" onClick={onCancel}>Cancel</Button>}
          <Button type="submit" disabled={busy} className={onCancel ? "" : "w-full"}>{busy ? <><LoaderCircle className="size-4 animate-spin" aria-hidden="true" />Working…</> : submit}</Button>
        </div>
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
