import { ApiError, onSessionExpired } from "@/data/http";
import { authRepository } from "@/data/repositories/authRepository";
import type { RegisterInput, SocialProvider, User } from "../models";
import { RuleError } from "../rules";

export const authService = {
  onSessionExpired,

  async currentUser(): Promise<User | null> {
    try {
      return await authRepository.me();
    } catch (error) {
      if (error instanceof ApiError && (error.status === 401 || error.status === 404)) return null;
      throw error;
    }
  },

  async login(email: string, password: string) {
    return (await authRepository.login(email.trim(), password)).user;
  },

  /** The API doesn't start a session on registration, so log in straight after. */
  async register(input: RegisterInput) {
    await authRepository.register(input);
    return this.login(input.email, input.password);
  },

  logout: () => authRepository.logout(),
  updateProfile: (name: string, phone: string | null) => authRepository.updateProfile(name, phone),

  async changePassword(current: string, next: string, repeat: string) {
    if (next !== repeat) throw new RuleError("The new passwords don't match.");
    await authRepository.changePassword(current, next);
  },

  async setPassword(next: string, repeat: string) {
    if (next !== repeat) throw new RuleError("The new passwords don't match.");
    await authRepository.setPassword(next);
  },

  socialLoginAvailable: authRepository.socialLoginAvailable,
  socialLoginUrl: (provider: SocialProvider, next: string | null) => authRepository.socialLoginUrl(provider, next ? { next } : {}),
  socialLinkUrl: (provider: SocialProvider) => authRepository.socialLoginUrl(provider, { link: "true" }),
  signInMethods: () => authRepository.signInMethods(),
  unlink: (provider: SocialProvider) => authRepository.unlink(provider),

  /** Only same-site paths are allowed as a redirect after login. */
  safeRedirect(next: string | null, user: User) {
    if (next && /^\/(?![/\\])/.test(next)) return next;
    return user.role === "Employee" ? "/staff" : "/";
  },
};
