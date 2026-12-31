"use client";
import Link from "next/link";
import { useCatalog } from "./catalogMenu";
import { Logo } from "./brand";
import { useSession } from "./session";

function Column({ title, links }: { title: string; links: [href: string, label: string][] }) {
  return (
    <nav aria-label={title}>
      <h2 className="mb-3 text-sm font-semibold">{title}</h2>
      <ul className="text-sm">
        {links.map(([href, label]) => <li key={href}><Link href={href} className="inline-block py-1.5 break-words text-white/75 transition-colors hover:text-white">{label}</Link></li>)}
      </ul>
    </nav>
  );
}

export function Footer() {
  const { user } = useSession();
  const categories = useCatalog().data?.categories.slice(0, 5) ?? [];
  return (
    <footer className="print:hidden bg-navy text-white [&_:focus-visible]:outline-white">
      <div className="shell grid grid-cols-2 gap-x-6 gap-y-10 py-12 lg:grid-cols-[1.6fr_1fr_1fr] lg:py-16">
        <div className="col-span-2 lg:col-span-1">
          <Logo light />
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-white/75">Phones, laptops, watches, audio and everyday gadgets. Order online or pick a branch near you.</p>
        </div>
        <Column title="Shop" links={[["/products", "Products"], ...categories.map((c): [string, string] => [`/products?categoryId=${c.id}`, c.name])]} />
        <Column title="Help" links={[["/branches", "Branches"], ...(user ? [["/account", "Your account"]] : [["/login", "Log in"], ["/register", "Sign up"]]) as [string, string][]]} />
      </div>
      <div className="border-t border-white/10"><p className="shell py-5 text-xs text-white/70" suppressHydrationWarning>© {new Date().getFullYear()} Mobix. All rights reserved.</p></div>
    </footer>
  );
}
