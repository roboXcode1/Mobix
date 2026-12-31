import { http } from "../http";
import type { RegisterInput, SignInMethods, SocialProvider, User } from "../types";

/** Empty when this site can't offer Google and GitHub logins. Set in next.config.ts. */
const SOCIAL_LOGIN_URL = process.env.NEXT_PUBLIC_SOCIAL_LOGIN_URL ?? "";

export const authRepository = {
  socialLoginAvailable: SOCIAL_LOGIN_URL !== "",
  /** A page to open, not to fetch: the provider sends the browser back to the API's own address. */
  socialLoginUrl: (provider: SocialProvider, query: Record<string, string>) =>
    `${SOCIAL_LOGIN_URL}/api/Auth/external/${provider}?${new URLSearchParams(query)}`,
  signInMethods: () => http.get<SignInMethods>("/Auth/external-logins"),
  unlink: (provider: SocialProvider) => http.delete(`/Auth/external-logins/${provider}`),
  setPassword: (newPassword: string) => http.post<void>("/Auth/set-password", { newPassword }),
  me: () => http.get<User>("/Auth/me"),
  login: (email: string, password: string) => http.post<{ user: User }>("/Auth/login", { email, password }),
  register: (input: RegisterInput) => http.post<{ user: User }>("/Auth/register", input),
  logout: () => http.post<void>("/Auth/logout"),
  updateProfile: (name: string, phone: string | null) => http.patch("/Auth/profile", { name, phone }),
  changePassword: (currentPassword: string, newPassword: string) =>
    http.patch("/Auth/change-password", { currentPassword, newPassword }),
};
