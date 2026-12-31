"use client";
import { usePathname } from "next/navigation";
import { Footer } from "./footer";
import { Header } from "./header";

/** The shop's menu and footer around each page. The staff area brings its own layout, in app/staff/layout.tsx. */
export function SiteFrame({ children }: { children: React.ReactNode }) {
  if (/^\/staff(\/|$)/.test(usePathname())) return <>{children}</>;
  return (
    <>
      <Header />
      {/* At least one screen tall, so the footer doesn't jump while a page loads. */}
      <main id="main" className="shell min-h-[calc(100dvh-60px)] flex-1 pt-6 pb-12 lg:pt-8 lg:pb-20">{children}</main>
      <Footer />
    </>
  );
}
