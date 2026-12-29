"use client";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, House, LayoutDashboard, LogOut, Menu, Package, Search, ShoppingCart, Smartphone, Store, UserRound, X, type LucideIcon } from "lucide-react";
import Form from "next/form";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { authService } from "@/business/services/authService";
import { Logo } from "./brand";
import { useAction } from "./hooks";
import { useSession } from "./session";

const drop = { initial: { opacity: 0, y: -8 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: -8 }, transition: { duration: 0.16 } };
const itemClass = "flex w-full items-center gap-3 whitespace-nowrap rounded-xl px-3 py-2.5 text-sm font-medium hover:bg-tint hover:text-brand aria-[current]:bg-tint aria-[current]:text-brand";

export function Header() {
  const { user, loading, cartCount, setUser } = useSession();
  const path = usePathname();
  const router = useRouter();
  const { busy, run } = useAction();
  // A menu belongs to the page it was opened on, so navigating closes it.
  const [menu, setMenu] = useState<{ name: "main" | "profile"; path: string } | null>(null);
  const open = menu?.path === path ? menu.name : null;
  const toggle = (name: "main" | "profile") => setMenu(open === name ? null : { name, path });
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenu(null);
    const onClick = (e: MouseEvent) => !root.current?.contains(e.target as Node) && setMenu(null);
    document.addEventListener("keydown", onKey);
    document.addEventListener("click", onClick);
    return () => { document.removeEventListener("keydown", onKey); document.removeEventListener("click", onClick); };
  }, []);

  const links: [string, string, LucideIcon][] = [["/", "Home", House], ["/products", "Phones", Smartphone], ["/#branches", "Our Branches", Store]];
  if (user?.role === "Customer") links.push(["/orders", "Orders", Package], ["/cart", "Cart", ShoppingCart]);
  if (user?.role === "Employee") links.push(["/staff", "Staff area", LayoutDashboard]);

  const nav = (all: typeof links) => all.map(([href, label, Icon]) => (
    <Link key={href} href={href} aria-current={(href === "/" ? path === "/" : path.startsWith(href)) ? "page" : undefined} onClick={() => setMenu(null)} className={itemClass}>
      <Icon className="size-4 xl:hidden" aria-hidden="true" />{label}
      {href === "/cart" && cartCount > 0 && <span className="rounded-full bg-brand px-1.5 py-0.5 text-[0.7rem] leading-none font-bold text-white">{cartCount}</span>}
    </Link>
  ));

  // Sends the words to the phones page, which does the searching.
  const search = (className: string) => (
    <Form action="/products" role="search" className={`relative ${className}`} onSubmit={() => setMenu(null)}>
      <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted" aria-hidden="true" />
      <input type="search" name="keyword" aria-label="Search phones" placeholder="Search phones" className="control !min-h-10 !rounded-full !bg-paper !py-2 !pl-10" />
    </Form>
  );

  const logout = (
    <button type="button" disabled={busy} className={`${itemClass} text-danger disabled:opacity-50`} onClick={async () => {
      if (await run(() => authService.logout(), "You're logged out")) { setMenu(null); setUser(null); router.push("/"); }
    }}><LogOut className="size-4" aria-hidden="true" />Log out</button>
  );

  return (
    <header ref={root} className="sticky top-0 z-40 border-b border-line bg-surface/90 backdrop-blur">
      <div className="shell flex items-center gap-3 py-3">
        <Logo />
        <nav aria-label="Main" className="ml-6 hidden items-center gap-1 lg:flex">{nav(links)}</nav>
        <div className="ml-auto flex items-center gap-2">
          {search("hidden w-44 md:block xl:w-64")}
          {!loading && (user ? (
            <div className="relative hidden lg:block">
              <button type="button" aria-expanded={open === "profile"} onClick={() => toggle("profile")} className="flex items-center gap-2 rounded-full border border-line py-1 pr-3 pl-1 hover:border-brand">
                <span className="flex size-8 items-center justify-center rounded-full bg-navy text-sm font-bold text-white uppercase" aria-hidden="true">{user.name.charAt(0)}</span>
                <span className="max-w-32 truncate text-sm font-medium">{user.name}</span>
                <ChevronDown className="size-4 text-muted" aria-hidden="true" />
              </button>
              <AnimatePresence>
                {open === "profile" && (
                  <motion.div {...drop} className="absolute right-0 mt-2 w-64 rounded-2xl border border-line bg-surface p-2 shadow-lift">
                    <div className="border-b border-line px-3 pt-1 pb-3"><p className="truncate text-sm font-semibold">{user.name}</p><p className="truncate text-xs text-muted">{user.email}</p></div>
                    <div className="pt-2">
                      <Link href="/account" onClick={() => setMenu(null)} className={itemClass}><UserRound className="size-4" aria-hidden="true" />Your account</Link>
                      {logout}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ) : (
            <>
              <Link href="/login" className="rounded-xl px-3 py-2 text-sm font-semibold hover:text-brand">Log in</Link>
              <Link href="/register" className="rounded-xl bg-brand px-4 py-2 text-sm font-semibold text-white hover:bg-brand-dark">Sign up</Link>
            </>
          ))}
          <button type="button" className="rounded-xl border border-line p-2 lg:hidden" aria-label="Menu" aria-expanded={open === "main"} onClick={() => toggle("main")}>
            {open === "main" ? <X className="size-5" aria-hidden="true" /> : <Menu className="size-5" aria-hidden="true" />}
          </button>
        </div>
      </div>
      <AnimatePresence>
        {open === "main" && (
          <motion.nav {...drop} aria-label="Main" className="space-y-1 border-t border-line px-4 py-3 lg:hidden">
            {search("mb-2 md:hidden")}
            {nav(user ? [...links, ["/account", "Account", UserRound]] : links)}
            {user && logout}
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
