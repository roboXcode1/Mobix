"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { isManager } from "@/business/rules";
import { Gate } from "@/components/gate";
import { useSession } from "@/components/session";

const STAFF = [["/staff", "Overview"], ["/staff/orders", "Orders"], ["/staff/payments", "Payments"], ["/staff/stock", "Stock"], ["/staff/products", "Products"], ["/staff/catalog", "Brands and categories"]];
const MANAGER_ONLY = [["/staff/employees", "Employees"], ["/staff/organisation", "Company and branches"]];

export default function StaffLayout({ children }: { children: React.ReactNode }) {
  const { user } = useSession();
  const path = usePathname();
  return (
    <Gate allow="staff">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[12rem_minmax(0,1fr)] lg:gap-10">
        <nav aria-label="Staff" className="-mx-4 flex gap-1 overflow-x-auto px-4 lg:mx-0 lg:flex-col lg:px-0">
          {[...STAFF, ...(isManager(user) ? MANAGER_ONLY : [])].map(([href, label]) => (
            <Link key={href} href={href} aria-current={path === href ? "page" : undefined}
              className="whitespace-nowrap rounded-md px-3 py-2 text-sm hover:bg-tint aria-[current]:bg-brand aria-[current]:text-white">{label}</Link>
          ))}
        </nav>
        <div className="min-w-0">{children}</div>
      </div>
    </Gate>
  );
}
