import { http } from "../http";
import type { RegisterInput, User } from "../types";

export const authRepository = {
  me: () => http.get<User>("/Auth/me"),
  login: (email: string, password: string) => http.post<{ user: User }>("/Auth/login", { email, password }),
  register: (input: RegisterInput) => http.post<{ user: User }>("/Auth/register", input),
  logout: () => http.post<void>("/Auth/logout"),
  updateProfile: (name: string, phone: string | null) => http.patch("/Auth/profile", { name, phone }),
  changePassword: (currentPassword: string, newPassword: string) =>
    http.patch("/Auth/change-password", { currentPassword, newPassword }),
};
