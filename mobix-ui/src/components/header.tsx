"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { authService } from "@/business/services/authService";
import { useAction } from "./hooks";
import { useSession } from "./session";

export function Header() {
  const { user, loading, cartCount, setUser } = useSession();
  const path = usePathname();
  const router = useRouter();
  const { busy, run } = useAction();

  const links: [string, string][] = [["/products", "Phones"]];
  if (user?.role === "Customer") links.push(["/orders", "Orders"], ["/cart", cartCount ? `Cart (${cartCount})` : "Cart"]);
  if (user?.role === "Employee") links.push(["/staff", "Staff area"]);
  if (user) links.push(["/account", "Account"]);

  return (
    <header className="border-b border-line bg-surface">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-1 px-4 py-3 sm:px-6">
        <Link href="/" className="mr-auto text-xl font-bold tracking-tight text-brand">Mobix</Link>
        <nav aria-label="Main" className="flex flex-wrap items-center gap-x-5 text-sm">
          {links.map(([href, label]) => (
            <Link key={href} href={href} aria-current={path.startsWith(href) ? "page" : undefined}
              className="py-2 underline-offset-8 hover:text-brand aria-[current]:font-medium aria-[current]:text-brand aria-[current]:underline">{label}</Link>
          ))}
          {!loading && (user ? (
            <button type="button" disabled={busy} className="py-2 text-muted hover:text-ink" onClick={async () => {
              if (await run(() => authService.logout(), "You're logged out")) { setUser(null); router.push("/"); }
            }}>Log out</button>
          ) : (
            <>
              <Link href="/login" className="py-2 hover:text-brand">Log in</Link>
              <Link href="/register" className="rounded-md bg-brand px-3 py-2 font-medium text-white hover:bg-brand-dark">Sign up</Link>
            </>
          ))}
        </nav>
      </div>
    </header>
  );
}
