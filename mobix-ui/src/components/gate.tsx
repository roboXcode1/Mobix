"use client";
import { usePathname } from "next/navigation";
import { isManager } from "@/business/rules";
import { useSession } from "./session";
import { Empty, LinkButton } from "./ui";

/** Shows its content only to the given kind of user. The API still enforces access itself. */
export function Gate({ allow, children }: { allow: "any" | "customer" | "staff" | "manager"; children: React.ReactNode }) {
  const { user, loading } = useSession();
  const path = usePathname();
  if (loading) return <p role="status" className="py-12 text-center text-muted">Loading…</p>;
  if (!user)
    return (
      <Empty title="Log in to see this page">
        <LinkButton href={`/login?next=${encodeURIComponent(path)}`} className="mt-3">Log in</LinkButton>
      </Empty>
    );
  const allowed =
    allow === "any" || (allow === "customer" && user.role === "Customer") ||
    (allow === "staff" && user.role === "Employee" && user.branchId !== null) || (allow === "manager" && isManager(user));
  if (allowed) return <>{children}</>;
  if (user.role === "Employee" && user.branchId === null)
    return <Empty title="Your account isn't assigned to a branch">Ask your branch manager for access.</Empty>;
  return <Empty title="Your account can't open this page">{allow === "customer" ? "Shopping needs a customer account." : "It's for showroom staff with the right role."}</Empty>;
}
