import Link from "next/link";

export function Logo({ light }: { light?: boolean }) {
  return (
    <Link href="/" aria-label="Mobix home" className="inline-flex shrink-0 items-center gap-2.5">
      <svg viewBox="0 0 32 32" className="size-8" aria-hidden="true">
        <rect width="32" height="32" rx="8" fill="#2453e6" />
        <path d="M9 23V9.5l7 8 7-8V23" fill="none" stroke="#fff" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span className={`text-xl font-bold tracking-tight ${light ? "text-white" : "text-navy"}`}>Mobix</span>
    </Link>
  );
}
