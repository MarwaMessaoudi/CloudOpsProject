"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { api, getToken, refreshAccessToken, setToken } from "./api";
import { closeSocket, getSocket } from "./realtime";
import type { Role, User } from "./types";

interface Session {
  user: User;
  accessToken: string;
}

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  isAdmin: boolean;
  /** DEVOPS or ADMIN: can create, edit and delete resources */
  canWrite: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (data: { email: string; password: string; firstName: string; lastName: string }) => Promise<void>;
  logout: () => Promise<void>;
  setUser: (user: User) => void;
  hasRole: (...roles: Role[]) => boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  // Restore the session on page load: the token lives in sessionStorage, the refresh cookie survives tabs
  useEffect(() => {
    (async () => {
      try {
        if (!getToken() && !(await refreshAccessToken())) return;
        setUser(await api<User>("/auth/me"));
      } catch {
        setToken(null);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  // Real-time connection, opened while a user is logged in
  useEffect(() => {
    if (!user) return;
    const socket = getSocket();
    socket.connect();

    // The access token expired: get a new one and reconnect
    const onAuthError = async () => {
      if (await refreshAccessToken()) socket.connect();
    };
    // The server closed the connection (role change, deactivation): check who we are now
    const onDisconnect = (reason: string) => {
      if (reason !== "io server disconnect") return;
      setTimeout(async () => {
        try {
          setUser(await api<User>("/auth/me"));
          socket.connect();
        } catch {
          setToken(null);
          setUser(null);
          router.replace("/login");
        }
      }, 500);
    };
    socket.on("auth:error", onAuthError);
    socket.on("disconnect", onDisconnect);
    return () => {
      socket.off("auth:error", onAuthError);
      socket.off("disconnect", onDisconnect);
      socket.disconnect();
    };
  }, [user?.id, user?.role, router]); // eslint-disable-line react-hooks/exhaustive-deps

  const startSession = useCallback((session: Session) => {
    setToken(session.accessToken);
    setUser(session.user);
  }, []);

  const login = useCallback(
    async (email: string, password: string) => {
      startSession(await api<Session>("/auth/login", { method: "POST", body: { email, password } }));
    },
    [startSession],
  );

  const register = useCallback(
    async (data: { email: string; password: string; firstName: string; lastName: string }) => {
      startSession(await api<Session>("/auth/register", { method: "POST", body: data }));
    },
    [startSession],
  );

  const logout = useCallback(async () => {
    closeSocket(); // first, so the server-side disconnect is not seen as a kick
    setUser(null);
    setToken(null);
    await api("/auth/logout", { method: "POST" }).catch(() => undefined);
    router.replace("/login");
  }, [router]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      loading,
      isAdmin: user?.role === "ADMIN",
      canWrite: user?.role === "ADMIN" || user?.role === "DEVOPS",
      login,
      register,
      logout,
      setUser,
      hasRole: (...roles) => !!user && roles.includes(user.role),
    }),
    [user, loading, login, register, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}