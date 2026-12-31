"use client";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, LayoutDashboard, LogOut, Package, ShoppingCart, UserRound, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { User } from "@/business/models";
import { authService } from "@/business/services/authService";
import { useAction } from "./hooks";
import { useSession } from "./session";

const drop = { initial: { opacity: 0, y: -6 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: -6 }, transition: { duration: 0.15 } };
export const itemClass = "flex min-h-11 w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-sm font-medium transition-colors hover:bg-tint hover:text-brand aria-[current]:bg-tint aria-[current]:text-brand";

/** A button that opens a panel. Arrow keys move through the panel, Esc closes it and returns to the button. */
export function Dropdown({ button, label, buttonClass, panelClass, children }: {
  button: React.ReactNode; label?: string; buttonClass: string; panelClass: string; children: (close: () => void) => React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const close = () => setOpen(false);

  useEffect(() => {
    if (!open) return;
    const outside = (e: Event) => { if (!root.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    return () => { document.removeEventListener("pointerdown", outside); document.removeEventListener("focusin", outside); };
  }, [open]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape" && open) { close(); trigger.current?.focus(); }
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    e.preventDefault();
    const step = e.key === "ArrowDown" ? 1 : -1;
    const move = () => {
      const items = [...(root.current?.querySelectorAll<HTMLElement>("[data-panel] a, [data-panel] button") ?? [])];
      const at = items.indexOf(document.activeElement as HTMLElement);
      items.at(at < 0 ? (step > 0 ? 0 : -1) : (at + step) % items.length)?.focus();
    };
    if (open) move();
    else { setOpen(true); requestAnimationFrame(move); }
  };

  return (
    <div ref={root} className="relative" onKeyDown={onKeyDown}>
      <button ref={trigger} type="button" aria-expanded={open} aria-label={label} onClick={() => setOpen(!open)} className={buttonClass}>
        {button}<ChevronDown className={`size-4 text-muted transition-transform duration-150 ${open ? "rotate-180" : ""}`} aria-hidden="true" />
      </button>
      <AnimatePresence>
        {open && <motion.div {...drop} data-panel className={`absolute top-full mt-2 rounded-2xl border border-line bg-surface p-2 shadow-lift ${panelClass}`}>{children(close)}</motion.div>}
      </AnimatePresence>
    </div>
  );
}

export function CartCount({ count }: { count: number }) {
  return count > 0 ? <span className="rounded-full bg-brand px-1.5 py-0.5 text-xs leading-none font-bold text-white tabular-nums">{count}</span> : null;
}

/** The pages an account can open, by role. */
const LINKS: Record<User["role"], [string, string, LucideIcon][]> = {
  Customer: [["/orders", "Your orders", Package], ["/cart", "Cart", ShoppingCart]],
  Employee: [["/staff", "Staff area", LayoutDashboard]],
};

export function AccountItems({ user, onPick }: { user: User; onPick: () => void }) {
  const { cartCount, setUser } = useSession();
  const path = usePathname();
  const router = useRouter();
  const { busy, run } = useAction();
  return (
    <>
      {[...LINKS[user.role], ["/account", "Your account", UserRound] as const].map(([href, label, Icon]) => (
        <Link key={href} href={href} onClick={onPick} aria-current={path === href || path.startsWith(`${href}/`) ? "page" : undefined} className={itemClass}><Icon className="size-4" aria-hidden="true" />{label}{href === "/cart" && <CartCount count={cartCount} />}</Link>
      ))}
      <button type="button" disabled={busy} className={`${itemClass} text-danger disabled:opacity-50`} onClick={async () => {
        if (await run(() => authService.logout(), "You're logged out")) { onPick(); setUser(null); router.push("/"); }
      }}><LogOut className="size-4" aria-hidden="true" />Log out</button>
    </>
  );
}

export function AccountMenu({ user }: { user: User }) {
  return (
    <Dropdown label={`Account menu for ${user.name}`} buttonClass="flex min-h-11 items-center gap-2 rounded-xl px-2 transition-colors hover:bg-tint" panelClass="right-0 w-64"
      button={<><span className="flex size-8 items-center justify-center rounded-full bg-navy text-sm font-bold text-white uppercase" aria-hidden="true">{user.name.charAt(0)}</span><span className="hidden max-w-28 truncate text-sm font-medium xl:block">{user.name}</span></>}>
      {(close) => (
        <>
          <div className="mb-2 border-b border-line px-3 pt-1 pb-3"><p className="truncate text-sm font-semibold">{user.name}</p><p className="truncate text-xs text-muted">{user.email}</p></div>
          <AccountItems user={user} onPick={close} />
        </>
      )}
    </Dropdown>
  );
}
