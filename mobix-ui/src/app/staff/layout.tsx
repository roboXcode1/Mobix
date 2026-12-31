"use client";
import { motion } from "framer-motion";
import { Boxes, Building2, ChartColumn, ChartNoAxesColumn, CreditCard, LayoutDashboard, Menu, PanelLeftClose, PanelLeftOpen, ShoppingBag, Smartphone, Store, Tags, Users, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { isManager } from "@/business/rules";
import { employeeService } from "@/business/services/organisationService";
import { AccountMenu, itemClass } from "@/components/accountMenu";
import { Logo } from "@/components/brand";
import { Gate } from "@/components/gate";
import { useLoad } from "@/components/hooks";
import { useSession } from "@/components/session";
import { Button, LinkButton, Sheet, SkipLink } from "@/components/ui";

type Item = [href: string, label: string, icon: LucideIcon];
const STAFF: Item[] = [["/staff", "Overview", LayoutDashboard], ["/staff/sale", "In-store sale", Store], ["/staff/orders", "Orders", ShoppingBag], ["/staff/payments", "Payments", CreditCard], ["/staff/stock", "Stock", Boxes], ["/staff/products", "Products", Smartphone]];
const REPORTS: Item = ["/staff/reports", "Reports", ChartColumn];
const SALES_ONLY: Item[] = [["/staff/my-sales", "My sales", ChartNoAxesColumn]];
const MANAGER_ONLY: Item[] = [["/staff/catalog", "Brands and categories", Tags], ["/staff/employees", "Employees", Users], ["/staff/organisation", "Company and branches", Building2]];
/** Managers also get Reports, right after Payments. */
const itemsFor = (manager: boolean) =>
  manager ? [...STAFF.flatMap((item) => (item[0] === "/staff/payments" ? [item, REPORTS] : [item])), ...MANAGER_ONLY] : [...STAFF, ...SALES_ONLY];
const titleOf = (path: string) => [...STAFF, REPORTS, ...SALES_ONLY, ...MANAGER_ONLY].find(([href]) => href === path)?.[1] ?? "Staff area";

function TopBar({ items }: { items: Item[] | null }) {
  const { user } = useSession();
  const path = usePathname();
  // The drawer belongs to the page it was opened on, so navigating closes it.
  const [drawer, setDrawer] = useState<string | null>(null);
  const branch = useLoad(async () => (items ? (await employeeService.me()).branchName : null), items ? user!.id : "");
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-surface print:hidden">
      <SkipLink />
      <div className="shell shell-wide flex h-16 items-center gap-2 sm:gap-3">
        {items && <Button variant="ghost" aria-label="Staff menu" aria-expanded={drawer === path} className="-ml-2 !px-3 lg:hidden" onClick={() => setDrawer(path)}><Menu className="size-5" aria-hidden="true" /></Button>}
        <div className={`border-r border-line pr-4 ${items ? "hidden lg:block" : "max-sm:hidden"}`}><Logo /></div>
        <div className="min-w-0 flex-1 lg:pl-1">
          <h1 className="truncate text-base leading-tight font-bold text-navy sm:text-lg">{titleOf(path)}</h1>
          {items && <p className="truncate text-xs text-muted sm:text-sm">{branch.data ?? (branch.error ? "Your branch" : "\u00a0")}</p>}
        </div>
        <LinkButton href="/" variant="secondary" aria-label="View shop" className="shrink-0 max-sm:!px-3"><Store className="size-4" aria-hidden="true" /><span className="max-sm:hidden">View shop</span></LinkButton>
        {user && <AccountMenu user={user} />}
      </div>
      {items && drawer === path && (
        <Sheet title="Staff menu" side="left" onClose={() => setDrawer(null)}>
          <nav aria-label="Staff" className="space-y-1">
            {items.map(([href, label, Icon]) => <Link key={href} href={href} onClick={() => setDrawer(null)} aria-current={path === href ? "page" : undefined} className={itemClass}><Icon className="size-[1.1rem] shrink-0" aria-hidden="true" />{label}</Link>)}
          </nav>
        </Sheet>
      )}
    </header>
  );
}

function Sidebar({ items, collapsed, onToggle }: { items: Item[]; collapsed: boolean; onToggle: () => void }) {
  const path = usePathname();
  const Toggle = collapsed ? PanelLeftOpen : PanelLeftClose;
  return (
    <aside className="sticky top-[5.5rem] hidden h-[calc(100dvh-7rem)] min-w-0 self-start overflow-y-auto rounded-2xl bg-navy p-3 shadow-lift lg:block print:!hidden">
      <button type="button" onClick={onToggle} aria-expanded={!collapsed} aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        className={`mb-1 block rounded-lg p-2 text-white/60 hover:bg-white/10 hover:text-white ${collapsed ? "mx-auto" : "ml-auto"}`}>
        <Toggle className="size-5" aria-hidden="true" />
      </button>
      <nav aria-label="Staff" className="flex flex-col gap-1">
        {items.map(([href, label, Icon]) => (
          <Link key={href} href={href} aria-current={path === href ? "page" : undefined} title={collapsed ? label : undefined}
            className={`relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium whitespace-nowrap text-white/70 transition-colors hover:bg-white/10 hover:text-white aria-[current]:text-white ${collapsed ? "justify-center" : ""}`}>
            {path === href && <motion.span layoutId="staff-active" className="absolute inset-0 rounded-xl bg-brand" />}
            <Icon className="relative size-[1.1rem] shrink-0" aria-hidden="true" />
            <span className={`relative ${collapsed ? "sr-only" : ""}`}>{label}</span>
          </Link>
        ))}
      </nav>
    </aside>
  );
}

export default function StaffLayout({ children }: { children: React.ReactNode }) {
  const { user } = useSession();
  const [collapsed, setCollapsed] = useState(false);
  // The same people the Gate lets in.
  const items = user?.role === "Employee" && user.branchId !== null ? itemsFor(isManager(user)) : null;
  return (
    <>
      <TopBar items={items} />
      <main id="main" data-dashboard className="flex-1 bg-paper">
        <div className="shell shell-wide pt-6 pb-16 lg:pb-6">
          <Gate allow="staff">
            <div className={`grid grid-cols-1 gap-6 print:!block lg:gap-8 ${collapsed ? "lg:grid-cols-[4.5rem_minmax(0,1fr)]" : "lg:grid-cols-[16rem_minmax(0,1fr)]"}`}>
              {items && <Sidebar items={items} collapsed={collapsed} onToggle={() => setCollapsed(!collapsed)} />}
              <div className="min-w-0">{children}</div>
            </div>
          </Gate>
        </div>
      </main>
    </>
  );
}
