"use client";
import { motion } from "framer-motion";
import { Boxes, Building2, CreditCard, LayoutDashboard, PanelLeftClose, PanelLeftOpen, ShoppingBag, Smartphone, Store, Tags, Users, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { isManager } from "@/business/rules";
import { Gate } from "@/components/gate";
import { useSession } from "@/components/session";

type Item = [href: string, label: string, icon: LucideIcon];
const STAFF: Item[] = [["/staff", "Overview", LayoutDashboard], ["/staff/sale", "In-store sale", Store], ["/staff/orders", "Orders", ShoppingBag], ["/staff/payments", "Payments", CreditCard], ["/staff/stock", "Stock", Boxes], ["/staff/products", "Products", Smartphone], ["/staff/catalog", "Brands and categories", Tags]];
const MANAGER_ONLY: Item[] = [["/staff/employees", "Employees", Users], ["/staff/organisation", "Company and branches", Building2]];

export default function StaffLayout({ children }: { children: React.ReactNode }) {
  const { user } = useSession();
  const path = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const Toggle = collapsed ? PanelLeftOpen : PanelLeftClose;
  return (
    <Gate allow="staff">
      <div className={`grid grid-cols-1 gap-6 lg:gap-8 ${collapsed ? "lg:grid-cols-[4.5rem_minmax(0,1fr)]" : "lg:grid-cols-[16rem_minmax(0,1fr)]"}`}>
        <aside className="min-w-0 rounded-2xl bg-navy p-2 shadow-lift lg:sticky lg:top-20 lg:min-h-[calc(100dvh-7rem)] lg:self-start lg:p-3">
          <button type="button" onClick={() => setCollapsed(!collapsed)} aria-expanded={!collapsed} aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="mb-1 ml-auto hidden rounded-lg p-2 text-white/60 hover:bg-white/10 hover:text-white lg:block">
            <Toggle className="size-5" aria-hidden="true" />
          </button>
          <nav aria-label="Staff" className="flex gap-1 overflow-x-auto lg:flex-col">
            {[...STAFF, ...(isManager(user) ? MANAGER_ONLY : [])].map(([href, label, Icon]) => (
              <Link key={href} href={href} aria-current={path === href ? "page" : undefined} title={collapsed ? label : undefined}
                className={`relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium whitespace-nowrap text-white/70 transition-colors hover:bg-white/10 hover:text-white aria-[current]:text-white ${collapsed ? "lg:justify-center" : ""}`}>
                {path === href && <motion.span layoutId="staff-active" className="absolute inset-0 rounded-xl bg-brand" />}
                <Icon className="relative size-[1.1rem] shrink-0" aria-hidden="true" />
                <span className={`relative ${collapsed ? "lg:sr-only" : ""}`}>{label}</span>
              </Link>
            ))}
          </nav>
        </aside>
        <div className="min-w-0">{children}</div>
      </div>
    </Gate>
  );
}
