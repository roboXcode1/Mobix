"use client";
import { useSearchParams } from "next/navigation";
import type { SocialProvider } from "@/business/models";
import { authService } from "@/business/services/authService";
import { PROVIDER_NAMES, readProvider, SOCIAL_PROVIDERS, socialLoginError } from "@/business/socialLogin";

export function ProviderIcon({ provider }: { provider: SocialProvider }) {
  return provider === "google" ? (
    <svg viewBox="0 0 24 24" className="size-5 shrink-0" aria-hidden="true">
      <path fill="#4285F4" d="M23.5 12.27c0-.85-.08-1.66-.22-2.45H12v4.64h6.45a5.52 5.52 0 0 1-2.39 3.62v3h3.87c2.26-2.09 3.57-5.16 3.57-8.81Z" />
      <path fill="#34A853" d="M12 24c3.24 0 5.96-1.07 7.93-2.91l-3.87-3c-1.07.72-2.44 1.15-4.06 1.15-3.13 0-5.78-2.11-6.73-4.95H1.28v3.1A12 12 0 0 0 12 24Z" />
      <path fill="#FBBC05" d="M5.27 14.29a7.2 7.2 0 0 1 0-4.58v-3.1H1.28a12 12 0 0 0 0 10.78l3.99-3.1Z" />
      <path fill="#EA4335" d="M12 4.76c1.76 0 3.34.61 4.59 1.8l3.43-3.43A11.98 11.98 0 0 0 1.28 6.61l3.99 3.1C6.22 6.87 8.87 4.76 12 4.76Z" />
    </svg>
  ) : (
    <svg viewBox="0 0 24 24" className="size-5 shrink-0 fill-current" aria-hidden="true">
      <path d="M12 .3a12 12 0 0 0-3.8 23.38c.6.12.83-.26.83-.57L9 21.07c-3.34.72-4.04-1.61-4.04-1.61-.55-1.39-1.34-1.76-1.34-1.76-1.08-.74.09-.73.09-.73 1.2.09 1.83 1.24 1.83 1.24 1.08 1.83 2.81 1.3 3.5 1 .1-.78.42-1.31.76-1.61-2.67-.3-5.47-1.33-5.47-5.93 0-1.31.47-2.38 1.24-3.22-.14-.3-.54-1.52.1-3.18 0 0 1-.32 3.3 1.23a11.5 11.5 0 0 1 6 0c2.28-1.55 3.29-1.23 3.29-1.23.64 1.66.24 2.88.12 3.18a4.65 4.65 0 0 1 1.23 3.22c0 4.61-2.8 5.63-5.48 5.92.42.36.81 1.1.81 2.22l-.01 3.29c0 .31.2.69.82.57A12 12 0 0 0 12 .3Z" />
    </svg>
  );
}

/** The reason a Google or GitHub login just failed, read from the address. */
export function SocialLoginError() {
  const query = useSearchParams();
  const message = socialLoginError(query.get("error"), readProvider(query.get("provider")));
  return message && <p role="alert" className="mb-5 rounded-xl bg-danger-tint px-3.5 py-2.5 text-sm font-medium text-danger">{message}</p>;
}

/** Plain links, so the browser opens the API itself: Google and GitHub must return to that address. */
export function SocialLogin({ next }: { next: string | null }) {
  if (!authService.socialLoginAvailable) return null;
  return (
    <>
      <div className="my-6 flex items-center gap-3 text-sm text-muted"><span className="h-px flex-1 bg-line" />or<span className="h-px flex-1 bg-line" /></div>
      <div className="space-y-3">
        {SOCIAL_PROVIDERS.map((provider) => (
          <a key={provider} href={authService.socialLoginUrl(provider, next)}
            className="flex min-h-11 w-full items-center justify-center gap-3 rounded-xl border border-line bg-surface px-4 py-2 text-sm font-semibold text-ink transition duration-200 hover:border-brand hover:text-brand active:scale-[0.97]">
            <ProviderIcon provider={provider} />Continue with {PROVIDER_NAMES[provider]}
          </a>
        ))}
      </div>
    </>
  );
}
