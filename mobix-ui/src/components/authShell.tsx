import { HeroPhoto } from "./heroPhoto";

/** The two-column frame for signing in and setting up. */
export function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto grid max-w-md overflow-hidden rounded-3xl border border-line bg-surface shadow-lift lg:max-w-5xl lg:grid-cols-2">
      <aside className="hero-surface hidden flex-col justify-center p-10 text-white lg:flex">
        <p className="text-3xl font-bold tracking-tight">Smarter mobile shopping starts here.</p>
        <p className="mt-3 text-white/75">Check stock at every branch and order online with Mobix.</p>
        <HeroPhoto className="mt-8 w-full" />
      </aside>
      <div className="min-w-0 self-center p-6 sm:p-10">{children}</div>
    </div>
  );
}
