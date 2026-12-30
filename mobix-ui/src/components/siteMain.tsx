"use client";
import { usePathname } from "next/navigation";

/** The page body, at least one screen tall so the footer doesn't jump while a page loads. The dashboard keeps its grey background and wider layout. */
export function SiteMain({ children }: { children: React.ReactNode }) {
  const dashboard = usePathname().startsWith("/staff");
  if (dashboard)
    return <main id="main" data-dashboard className="flex-1 bg-paper"><div className="shell shell-wide pt-8 pb-24">{children}</div></main>;
  return <main id="main" className="shell min-h-[calc(100dvh-60px)] flex-1 pt-6 pb-12 lg:pt-8 lg:pb-20">{children}</main>;
}
