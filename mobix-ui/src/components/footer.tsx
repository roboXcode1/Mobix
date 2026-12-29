"use client";
import { MapPin, Phone } from "lucide-react";
import Link from "next/link";
import { branchService } from "@/business/services/organisationService";
import { Logo } from "./brand";
import { useLoad } from "./hooks";
import { useSession } from "./session";

export function Footer() {
  const { user } = useSession();
  const branches = useLoad(() => branchService.list()).data?.slice(0, 3) ?? [];
  const links: [string, string][] = [["/", "Home"], ["/products", "Phones"], ["/#branches", "Our branches"]];
  if (!user) links.push(["/login", "Log in"], ["/register", "Sign up"]);
  if (user?.role === "Customer") links.push(["/orders", "Orders"], ["/cart", "Cart"]);
  if (user?.role === "Employee") links.push(["/staff", "Staff area"]);
  if (user) links.push(["/account", "Account"]);
  return (
    <footer className="mt-16 bg-navy text-white">
      <div className="shell grid gap-10 py-14 md:grid-cols-[1.4fr_0.8fr_1.4fr]">
        <div>
          <Logo light />
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-white/70">Mobix is a modern mobile showroom management platform designed to simplify smartphone shopping, product management, inventory tracking, and showroom operations.</p>
        </div>
        <nav aria-label="Footer">
          <h2 className="mb-4 text-sm font-semibold">Quick links</h2>
          <ul className="space-y-2.5 text-sm">
            {links.map(([href, label]) => <li key={href}><Link href={href} className="text-white/70 hover:text-accent">{label}</Link></li>)}
          </ul>
        </nav>
        {branches.length > 0 && (
          <div>
            <h2 className="mb-4 text-sm font-semibold">Visit us</h2>
            <ul className="space-y-4 text-sm text-white/70">
              {branches.map((b) => (
                <li key={b.id}>
                  <p className="font-medium text-white">{b.name}</p>
                  <p className="mt-1 flex gap-2"><MapPin className="mt-0.5 size-4 shrink-0" aria-hidden="true" />{b.address}</p>
                  <a href={`tel:${b.phone}`} className="mt-0.5 flex items-center gap-2 hover:text-accent"><Phone className="size-4" aria-hidden="true" />{b.phone}</a>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
      <p className="border-t border-white/10 px-4 py-5 text-center text-xs text-white/60" suppressHydrationWarning>© {new Date().getFullYear()} Mobix. All rights reserved.</p>
    </footer>
  );
}
