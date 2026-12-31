"use client";
import { ChevronDown, Menu, Search, ShoppingCart, X } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import type { NamedItem } from "@/business/models";
import { AccountItems, AccountMenu, CartCount, Dropdown, itemClass } from "./accountMenu";
import { Logo } from "./brand";
import { useCatalog } from "./catalogMenu";
import { useSession } from "./session";
import { Button, Input, LinkButton, Sheet, Skeleton, SkeletonGroup, SkipLink } from "./ui";

const linkClass = "inline-flex min-h-11 items-center gap-1 rounded-xl px-2.5 text-sm font-medium whitespace-nowrap transition-colors hover:text-brand aria-[current]:text-brand xl:px-3";

const LISTS = [
  { title: "Categories", key: "categories", param: "categoryId" },
  { title: "Brands", key: "brands", param: "brandId" },
] as const;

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

export function Header() {
  const { user, loading, cartCount } = useSession();
  const path = usePathname();
  // Each belongs to the page it was opened on, so navigating closes it.
  const [panel, setPanel] = useState<{ name: "menu" | "search"; path: string } | null>(null);
  const open = panel?.path === path ? panel.name : null;
  const closePanel = () => setPanel(null);

  const current = (href: string) => ((href === "/" ? path === "/" : path === href || path.startsWith(`${href}/`)) ? "page" as const : undefined);

  return (
    <header className="print:hidden sticky top-0 z-40 border-b border-line bg-surface">
      <SkipLink />
      <div className="shell flex h-[60px] items-center gap-2 lg:h-[72px]">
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
              <AccountMenu user={user} />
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
          {user && <div className="mt-4 border-t border-line pt-4"><p className="mb-1 truncate px-3 text-sm text-muted">{user.name}</p><AccountItems user={user} onPick={closePanel} /></div>}
        </Sheet>
      )}
    </header>
  );
}
