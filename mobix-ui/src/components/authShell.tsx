/** The centred card for logging in, signing up and setting up. */
export function AuthShell({ children }: { children: React.ReactNode }) {
  return <div className="mx-auto w-full max-w-[440px] rounded-2xl border border-line bg-surface p-6 sm:p-8 lg:mt-8">{children}</div>;
}
