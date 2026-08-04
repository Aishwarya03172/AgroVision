import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useQueryClient } from "@tanstack/react-query";
import { authApi } from "@/features/auth/api";
import type { LoginPayload, RegisterPayload } from "@/features/auth/api";
import { authKeys } from "@/features/auth/keys";
import { farmKeys } from "@/features/farm/keys";
import { farmApi } from "@/features/farm/api";
import type { User } from "@/types";
import { tokenStorage } from "@/utils";

type AuthContextValue = {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (payload: LoginPayload) => Promise<User>;
  register: (payload: RegisterPayload) => Promise<User>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<User | null>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(() =>
    Boolean(tokenStorage.getAccessToken())
  );

  const refreshProfile = useCallback(async () => {
    const token = tokenStorage.getAccessToken();
    if (!token) {
      setUser(null);
      return null;
    }
    const { data } = await authApi.me();
    setUser(data.data);
    queryClient.setQueryData(authKeys.me(), data.data);
    return data.data;
  }, [queryClient]);

  useEffect(() => {
    let active = true;
    (async () => {
      if (!tokenStorage.getAccessToken()) {
        if (active) {
          setUser(null);
          setIsLoading(false);
        }
        return;
      }
      try {
        await refreshProfile();
      } catch {
        tokenStorage.clear();
        if (active) setUser(null);
      } finally {
        if (active) setIsLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [refreshProfile]);

  const login = useCallback(
    async (payload: LoginPayload) => {
      const { data } = await authApi.login(payload);
      tokenStorage.setTokens(data.data.accessToken, data.data.refreshToken);
      // Profile is authoritative from /me (tokens only in storage).
      const profile = await refreshProfile();
      const nextUser = profile ?? data.data.user;
      setUser(nextUser);

      // Prefetch farms for farmer dashboard warm start.
      if (nextUser.role === "FARMER" || nextUser.role === "VIEWER") {
        void queryClient.prefetchQuery({
          queryKey: farmKeys.list(),
          queryFn: async () => (await farmApi.list()).data.data,
          staleTime: 60_000,
        });
      }

      return nextUser;
    },
    [queryClient, refreshProfile]
  );

  const register = useCallback(
    async (payload: RegisterPayload) => {
      const { data } = await authApi.register(payload);
      tokenStorage.setTokens(data.data.accessToken, data.data.refreshToken);
      const profile = await refreshProfile();
      const nextUser = profile ?? data.data.user;
      setUser(nextUser);
      void queryClient.prefetchQuery({
        queryKey: farmKeys.list(),
        queryFn: async () => (await farmApi.list()).data.data,
        staleTime: 60_000,
      });
      return nextUser;
    },
    [queryClient, refreshProfile]
  );

  const logout = useCallback(async () => {
    try {
      if (tokenStorage.getAccessToken()) {
        await authApi.logout();
      }
    } catch {
      // ignore
    } finally {
      tokenStorage.clear();
      setUser(null);
      queryClient.clear();
      if (!window.location.pathname.startsWith("/login")) {
        window.location.assign("/login");
      }
    }
  }, [queryClient]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isAuthenticated: Boolean(tokenStorage.getAccessToken() && user),
      isLoading,
      login,
      register,
      logout,
      refreshProfile,
    }),
    [user, isLoading, login, register, logout, refreshProfile]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuthContext() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
