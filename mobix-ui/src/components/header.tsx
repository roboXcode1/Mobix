"use client";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, LayoutDashboard, LogOut, Menu, Package, Search, ShoppingCart, UserRound, X, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import type { NamedItem, User } from "@/business/models";
import { authService } from "@/business/services/authService";
import { Logo } from "./brand";
import { useCatalog } from "./catalogMenu";
import { useAction } from "./hooks";
import { useSession } from "./session";
import { Button, Input, LinkButton, Sheet, Skeleton, SkeletonGroup } from "./ui";

const drop = { initial: { opacity: 0, y: -6 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: -6 }, transition: { duration: 0.15 } };
const linkClass = "inline-flex min-h-11 items-center gap-1 rounded-xl px-2.5 text-sm font-medium whitespace-nowrap transition-colors hover:text-brand aria-[current]:text-brand xl:px-3";
const itemClass = "flex min-h-11 w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-sm font-medium transition-colors hover:bg-tint hover:text-brand aria-[current]:bg-tint aria-[current]:text-brand";

const LISTS = [
  { title: "Categories", key: "categories", param: "categoryId" },
  { title: "Brands", key: "brands", param: "brandId" },
] as const;

/** The pages an account can open, by role. */
function accountLinks(user: User): [string, string, LucideIcon][] {
  return [
    ...(user.role === "Customer" ? [["/orders", "Your orders", Package], ["/cart", "Cart", ShoppingCart]] : [["/staff", "Staff area", LayoutDashboard]]) as [string, string, LucideIcon][],
    ["/account", "Your account", UserRound],
  ];
}

/** Opens the products page with these words. On that page it keeps the chosen filters. */
function SearchBox({ className = "", autoFocus, onDone }: { className?: string; autoFocus?: boolean; onDone?: () => void }) {
  const router = useRouter();
  const path = usePathname();
  const params = useSearchParams();
  const onProducts = path === "/products";
  const keyword = onProducts ? (params.get("keyword") ?? "") : "";
  return (
    <form role="search" aria-label="Products" action="/products" className={`relative ${className}`} onSubmit={(e) => {
      e.preventDefault();
      const query = new URLSearchParams(onProducts ? params : undefined);
      const words = String(new FormData(e.currentTarget).get("keyword") ?? "").trim();
      if (words) query.set("keyword", words); else query.delete("keyword");
      router.push(query.size ? `/products?${query}` : "/products");
      onDone?.();
    }}>
      <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted" aria-hidden="true" />
      {/* The key shows the address bar's words again after going back or clearing filters. */}
      <Input key={keyword} type="search" name="keyword" defaultValue={keyword} autoFocus={autoFocus} aria-label="Search products" placeholder="Search phones, laptops, accessories..." className="!bg-paper !pl-10 text-ellipsis" />
    </form>
  );
}

/** A button that opens a panel. Arrow keys move through the panel, Esc closes it and returns to the button. */
function Dropdown({ button, label, buttonClass, panelClass, children }: {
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

function CatalogLinks({ list, onPick }: { list: (typeof LISTS)[number]; onPick: () => void }) {
  const catalog = useCatalog();
  if (catalog.error)
    return <div role="alert" className="p-3 text-sm"><p>{`Couldn't load ${list.title.toLowerCase()}.`}</p><Button variant="secondary" className="mt-3" onClick={catalog.reload}>Try again</Button></div>;
  if (!catalog.data) return <SkeletonGroup className="space-y-2 p-2"><Skeleton className="h-7" /><Skeleton className="h-7" /><Skeleton className="h-7" /></SkeletonGroup>;
  const items: NamedItem[] = catalog.data[list.key];
  if (!items.length) return <p className="p-3 text-sm text-muted">Nothing here yet.</p>;
  return (
    <ul>
      {items.map((item) => <li key={item.id}><Link href={`/products?${list.param}=${item.id}`} onClick={onPick} className={itemClass}><span className="min-w-0 break-words">{item.name}</span></Link></li>)}
    </ul>
  );
}

function CartCount({ count }: { count: number }) {
  return count > 0 ? <span className="rounded-full bg-brand px-1.5 py-0.5 text-xs leading-none font-bold text-white tabular-nums">{count}</span> : null;
}

export function Header() {
  const { user, loading, cartCount, setUser } = useSession();
  const path = usePathname();
  const router = useRouter();
  const { busy, run } = useAction();
  // Each belongs to the page it was opened on, so navigating closes it.
  const [panel, setPanel] = useState<{ name: "menu" | "search"; path: string } | null>(null);
  const open = panel?.path === path ? panel.name : null;
  const closePanel = () => setPanel(null);

  const current = (href: string) => ((href === "/" ? path === "/" : path === href || path.startsWith(`${href}/`)) ? "page" as const : undefined);

  const account = (onPick: () => void) => user && (
    <>
      {accountLinks(user).map(([href, label, Icon]) => (
        <Link key={href} href={href} onClick={onPick} aria-current={current(href)} className={itemClass}><Icon className="size-4" aria-hidden="true" />{label}{href === "/cart" && <CartCount count={cartCount} />}</Link>
      ))}
      <button type="button" disabled={busy} className={`${itemClass} text-danger disabled:opacity-50`} onClick={async () => {
        if (await run(() => authService.logout(), "You're logged out")) { onPick(); setUser(null); router.push("/"); }
      }}><LogOut className="size-4" aria-hidden="true" />Log out</button>
    </>
  );

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-surface">
      <a href="#main" className="sr-only z-50 rounded-xl bg-brand px-4 py-3 text-sm font-semibold text-white focus:not-sr-only focus:absolute focus:top-2 focus:left-2">Skip to content</a>
      <div className={`shell flex h-[60px] items-center gap-2 lg:h-[72px] ${path.startsWith("/staff") ? "shell-wide" : ""}`}>
        <Logo />
        <nav aria-label="Main" className="ml-2 hidden items-center lg:flex xl:ml-6">
          <Link href="/" aria-current={current("/")} className={linkClass}>Home</Link>
          <Link href="/products" aria-current={current("/products")} className={linkClass}>Products</Link>
          {LISTS.map((list) => (
            <Dropdown key={list.key} button={list.title} buttonClass={linkClass} panelClass="left-0 max-h-[70dvh] w-64 overflow-y-auto">
              {(close) => <CatalogLinks list={list} onPick={close} />}
            </Dropdown>
          ))}
          <Link href="/branches" aria-current={current("/branches")} className={linkClass}>Branches</Link>
        </nav>
        <div className="ml-auto flex min-w-0 items-center justify-end gap-1 lg:flex-1 lg:gap-2">
          <Suspense><SearchBox className="hidden w-full max-w-[420px] min-w-0 lg:block" /></Suspense>
          <Button variant="ghost" aria-label="Search" aria-expanded={open === "search"} className="!px-3 lg:hidden" onClick={() => setPanel(open === "search" ? null : { name: "search", path })}>
            {open === "search" ? <X className="size-5" aria-hidden="true" /> : <Search className="size-5" aria-hidden="true" />}
          </Button>
          {user?.role === "Customer" && (
            <LinkButton href="/cart" variant="ghost" aria-label={cartCount ? `Cart, ${cartCount} items` : "Cart"} className="relative !px-3">
              <ShoppingCart className="size-5" aria-hidden="true" />
              <span className="absolute top-0.5 right-0"><CartCount count={cartCount} /></span>
            </LinkButton>
          )}
          <div className="hidden min-w-[168px] shrink-0 items-center justify-end gap-1 lg:flex">
            {loading ? <Skeleton className="h-11 w-[168px] !rounded-xl" /> : user ? (
              <Dropdown label={`Account menu for ${user.name}`} buttonClass="flex min-h-11 items-center gap-2 rounded-xl px-2 transition-colors hover:bg-tint" panelClass="right-0 w-64"
                button={<><span className="flex size-8 items-center justify-center rounded-full bg-navy text-sm font-bold text-white uppercase" aria-hidden="true">{user.name.charAt(0)}</span><span className="hidden max-w-28 truncate text-sm font-medium xl:block">{user.name}</span></>}>
                {(close) => (
                  <>
                    <div className="mb-2 border-b border-line px-3 pt-1 pb-3"><p className="truncate text-sm font-semibold">{user.name}</p><p className="truncate text-xs text-muted">{user.email}</p></div>
                    {account(close)}
                  </>
                )}
              </Dropdown>
            ) : (
              <><LinkButton href="/login" variant="ghost">Log in</LinkButton><LinkButton href="/register">Sign up</LinkButton></>
            )}
          </div>
          <Button variant="ghost" aria-label="Menu" aria-expanded={open === "menu"} className="-mr-2 !px-3 lg:hidden" onClick={() => setPanel({ name: "menu", path })}><Menu className="size-5" aria-hidden="true" /></Button>
        </div>
      </div>
      {open === "search" && <div className="border-t border-line px-4 py-3 md:px-6 lg:hidden"><Suspense><SearchBox autoFocus onDone={closePanel} /></Suspense></div>}
      {open === "menu" && (
        <Sheet title="Menu" side="right" onClose={closePanel}
          footer={!loading && !user && <div className="grid grid-cols-2 gap-2"><LinkButton href="/login" variant="secondary" onClick={closePanel}>Log in</LinkButton><LinkButton href="/register" onClick={closePanel}>Sign up</LinkButton></div>}>
          <nav aria-label="Main">
            <Link href="/" onClick={closePanel} aria-current={current("/")} className={itemClass}>Home</Link>
            <Link href="/products" onClick={closePanel} aria-current={current("/products")} className={itemClass}>Products</Link>
            {LISTS.map((list) => (
              <details key={list.key} className="group">
                <summary className={`${itemClass} list-none justify-between [&::-webkit-details-marker]:hidden`}>{list.title}<ChevronDown className="size-4 text-muted transition-transform duration-150 group-open:rotate-180" aria-hidden="true" /></summary>
                <div className="ml-3 border-l border-line pl-2"><CatalogLinks list={list} onPick={closePanel} /></div>
              </details>
            ))}
            <Link href="/branches" onClick={closePanel} aria-current={current("/branches")} className={itemClass}>Branches</Link>
          </nav>
          {user && <div className="mt-4 border-t border-line pt-4"><p className="mb-1 truncate px-3 text-sm text-muted">{user.name}</p>{account(closePanel)}</div>}
        </Sheet>
      )}
    </header>
  );
}
