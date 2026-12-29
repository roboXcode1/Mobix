import Link from "next/link";

export function Logo({ light }: { light?: boolean }) {
  return (
    <Link href="/" className="inline-flex items-center gap-2.5">
      <svg viewBox="0 0 32 32" className="size-8" aria-hidden="true">
        <defs><linearGradient id="logo" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#2453e6" /><stop offset="1" stopColor="#22c3e6" /></linearGradient></defs>
        <rect width="32" height="32" rx="9" fill="url(#logo)" />
        <rect x="10" y="6" width="12" height="20" rx="3" fill="none" stroke="#fff" strokeWidth="2" />
        <path d="M14 22.5h4" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
      </svg>
      <span className={`text-xl font-bold tracking-tight ${light ? "text-white" : "text-navy"}`}>Mobix</span>
    </Link>
  );
}

