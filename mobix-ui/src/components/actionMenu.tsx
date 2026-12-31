"use client";
import { EllipsisVertical, type LucideIcon } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { Button } from "./ui";

export interface MenuAction { label: string; icon: LucideIcon; danger?: boolean; onSelect: () => void }

/** A three-dot button with a small menu. Arrow keys move, Esc closes and returns to the button. */
export function ActionMenu({ label, actions }: { label: string; actions: MenuAction[] }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const items = () => [...(root.current?.querySelectorAll<HTMLElement>("[role=menuitem]") ?? [])];
  const toButton = () => root.current?.querySelector<HTMLElement>("[aria-haspopup]")?.focus();

  useEffect(() => {
    if (!open) return;
    items()[0]?.focus();
    const outside = (e: Event) => { if (!root.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    return () => { document.removeEventListener("pointerdown", outside); document.removeEventListener("focusin", outside); };
  }, [open]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (!open) return;
    if (e.key === "Escape") { setOpen(false); toButton(); return; }
    const all = items();
    const at = all.indexOf(document.activeElement as HTMLElement);
    const next = { ArrowDown: (at + 1) % all.length, ArrowUp: at - 1, Home: 0, End: -1 }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    all.at(next)?.focus();
  };

  return (
    <div ref={root} className="relative" onKeyDown={onKeyDown}>
      <Button variant="secondary" aria-label={label} aria-haspopup="menu" aria-expanded={open} aria-controls={open ? id : undefined} className="!px-3" onClick={() => setOpen(!open)}><EllipsisVertical className="size-5" aria-hidden="true" /></Button>
      {open && (
        <div id={id} role="menu" aria-label={label} className="absolute top-full right-0 z-20 mt-1 w-44 rounded-xl border border-line bg-surface p-1.5 shadow-lift">
          {actions.map(({ label: text, icon: Icon, danger, onSelect }) => (
            // Focus goes back to the button first, so a dialog returns there when it closes.
            <button key={text} type="button" role="menuitem" tabIndex={-1} onClick={() => { setOpen(false); toButton(); onSelect(); }}
              className={`flex min-h-11 w-full items-center gap-3 rounded-lg px-3 text-left text-sm font-medium transition-colors ${danger ? "text-danger hover:bg-danger-tint" : "hover:bg-tint hover:text-brand"}`}>
              <Icon className="size-4" aria-hidden="true" />{text}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
