"use client";
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import type { User } from "@/business/models";
import { authService } from "@/business/services/authService";
import { cartService } from "@/business/services/cartService";

interface Session {
  user: User | null;
  loading: boolean;
  cartCount: number;
  setUser: (user: User | null) => void;
  refreshUser: () => Promise<void>;
  refreshCart: () => void;
}
const SessionContext = createContext<Session | null>(null);

export function useSession() {
  const session = useContext(SessionContext);
  if (!session) throw new Error("useSession needs SessionProvider");
  return session;
}

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [cartCount, setCartCount] = useState(0);
  const isCustomer = user?.role === "Customer";

  const refreshUser = useCallback(async () => setUser(await authService.currentUser()), []);
  const refreshCart = useCallback(() => {
    cartService.count().then(setCartCount, () => {});
  }, []);

  useEffect(() => {
    authService.onSessionExpired(() => setUser(null));
    // If the API is down the visitor is treated as logged out; each page reports its own load error.
    authService.currentUser().then(setUser, () => {}).finally(() => setLoading(false));
    return () => authService.onSessionExpired(null);
  }, []);

  useEffect(() => {
    if (isCustomer) refreshCart();
  }, [isCustomer, user?.id, refreshCart]);

  return (
    <SessionContext value={{ user, loading, cartCount: isCustomer ? cartCount : 0, setUser, refreshUser, refreshCart }}>
      {children}
    </SessionContext>
  );
}
