import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { api, getToken, setToken } from "../lib/api";
import type { User } from "../types";

type AuthContextValue = {
  user: User | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<User>;
  signUp: (data: { name: string; email: string; phone: string; password: string }) => Promise<User>;
  signOut: () => void;
  changePassword: (currentPassword: string, newPassword: string) => Promise<User>;
};
const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const signOut = useCallback(() => {
    setToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    let active = true;
    const onExpired = () => signOut();
    window.addEventListener("grocerflow:session-expired", onExpired);
    if (!getToken()) {
      setLoading(false);
      return () => window.removeEventListener("grocerflow:session-expired", onExpired);
    }
    api<{ user: User }>("/auth/me")
      .then((result) => { if (active) setUser(result.user); })
      .catch(() => { if (active) { setToken(null); setUser(null); } })
      .finally(() => { if (active) setLoading(false); });
    return () => {
      active = false;
      window.removeEventListener("grocerflow:session-expired", onExpired);
    };
  }, [signOut]);

  const signIn = useCallback(async (email: string, password: string) => {
    const result = await api<{ token: string; user: User }>("/auth/login", { method: "POST", body: JSON.stringify({ email, password }) });
    setToken(result.token);
    setUser(result.user);
    return result.user;
  }, []);

  const signUp = useCallback(async (data: { name: string; email: string; phone: string; password: string }) => {
    const result = await api<{ token: string; user: User }>("/auth/register", { method: "POST", body: JSON.stringify(data) });
    setToken(result.token);
    setUser(result.user);
    return result.user;
  }, []);

  const changePassword = useCallback(async (currentPassword: string, newPassword: string) => {
    const result = await api<{ token: string; user: User }>("/auth/change-password", { method: "POST", body: JSON.stringify({ currentPassword, newPassword }) });
    setToken(result.token);
    setUser(result.user);
    return result.user;
  }, []);

  const value = useMemo(() => ({ user, loading, signIn, signUp, signOut, changePassword }), [user, loading, signIn, signUp, signOut, changePassword]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used inside AuthProvider");
  return value;
}
