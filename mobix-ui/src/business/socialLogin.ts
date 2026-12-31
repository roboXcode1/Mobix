import type { SignInMethods, SocialProvider } from "./models";

export const SOCIAL_PROVIDERS: SocialProvider[] = ["google", "github"];
export const PROVIDER_NAMES: Record<SocialProvider, string> = { google: "Google", github: "GitHub" };

/** The provider named in the address, or null when it isn't one we know. */
export const readProvider = (value: string | null) => SOCIAL_PROVIDERS.find((p) => p === value) ?? null;

/** Explains the `error` code the API puts in the address after a refused login. Null for an unknown code. */
export function socialLoginError(code: string | null, provider: SocialProvider | null): string | null {
  const name = provider ? PROVIDER_NAMES[provider] : "Google or GitHub";
  switch (code) {
    case "cancelled": return `You cancelled the ${name} login. Try again, or use your email and password.`;
    case "failed": return `The ${name} login didn't finish. Please try again.`;
    case "not_configured": return `${name} login isn't set up yet. Use your email and password for now.`;
    case "no_verified_email": return `Your ${name} account has no verified email. Verify it with ${name}, then try again.`;
    case "email_in_use": return `This email already has a Mobix account. Log in with your password, then link ${name} on your account page.`;
    case "account_disabled": return "This account can't log in any more. Ask your branch manager for access.";
    case "linked_to_other": return `This ${name} account is already linked to another Mobix account.`;
    case "already_linked": return `Your account already has a ${name} login. Unlink it first to use another one.`;
    case "login_required": return `Log in first, then link ${name} on your account page.`;
    default: return null;
  }
}

/** Whether the user could still log in without this provider. The API checks this too. */
export const canUnlink = (methods: SignInMethods, provider: SocialProvider) =>
  methods.hasPassword || methods.providers.some((p) => p.provider !== provider && p.linked && p.configured);
