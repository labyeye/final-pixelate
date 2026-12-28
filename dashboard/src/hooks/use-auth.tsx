"use client";

import { apiFetch } from "@/lib/api-fetch";
import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useLayoutEffect,
  ReactNode,
} from "react";
import { clearSnapshots } from "@/lib/load-list";
import { AppShellSkeleton } from "@/components/layout/app-shell-skeleton";
import type { User } from "@/lib/data";
import { useRouter, usePathname } from "next/navigation";

interface AuthContextType {
  user: User | null;
  login: (userId: number) => boolean;
  logout: () => void;
  loading: boolean;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const useBeforePaint = typeof window === "undefined" ? useEffect : useLayoutEffect;

// The signed-in user, kept so the next visit does not start with a wait. Tied to the token it was loaded with.
const SAVED_USER = "saved_user";
const tokenTail = () => (localStorage.getItem("auth_token") || "").slice(-24);

function readSavedUser(): User | null {
  try {
    const { token, user } = JSON.parse(localStorage.getItem(SAVED_USER) || "null") ?? {};
    const userId = sessionStorage.getItem("userId");
    if (!user || !token || token !== tokenTail()) return null;
    return userId && String(user.id ?? user._id) !== userId ? null : user;
  } catch {
    return null;
  }
}

function saveUser(user: User) {
  try {
    localStorage.setItem(SAVED_USER, JSON.stringify({ token: tokenTail(), user }));
  } catch {
    forgetUser(); // storage is full, for example because of a large photo
  }
}

function forgetUser() {
  clearSnapshots();
  try { localStorage.removeItem(SAVED_USER); } catch {}
}

const publicRoutes = ["/login"];

const clientRoutes = ["/client-portal"];

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const pathname = usePathname();

  // Open straight away as the last known user. The server still checks every request, and /api/me below corrects this.
  useBeforePaint(() => {
    const saved = readSavedUser();
    if (saved) {
      setUser(saved);
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let mounted = true;
    const signedOut = () => {
      sessionStorage.removeItem("userId");
      forgetUser();
      if (mounted) setUser(null);
    };
    (async () => {
      try {
        const storedUserId = sessionStorage.getItem("userId");
        if (!localStorage.getItem("auth_token")) return signedOut();

        const res = await apiFetch("/api/me");
        if ([401, 403, 404].includes(res.status)) return signedOut();
        if (!res.ok) throw new Error(`/api/me answered ${res.status}`);
        const currentUser = (await res.json()) as User;
        const currentUserId = currentUser.id ?? currentUser._id;
        if (!currentUserId || (storedUserId && String(currentUserId) !== storedUserId)) return signedOut();
        saveUser(currentUser);
        // Same details as before: keep the old object, so pages do not load their data twice.
        if (mounted) setUser((old) => (JSON.stringify(old) === JSON.stringify(currentUser) ? old : currentUser));
      } catch (e) {
        // Server or network trouble is not a sign-out: keep the user that is already on screen, if any.
        console.error("Could not load the current user.", e);
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [pathname]);

  useEffect(() => {
    if (!loading) {
      const isPublic = publicRoutes.includes(pathname);
      if (!user && !isPublic) {
        router.push("/login");
      }

      if (
        user &&
        user.role !== "client" &&
        clientRoutes.some((r) => pathname.startsWith(r))
      ) {
        router.push("/dashboard");
      }
    }
  }, [loading, user, pathname, router]);

  const login = (userId: string | number) => {
    sessionStorage.setItem("userId", String(userId));

    (async () => {
      try {
        const token = localStorage.getItem("auth_token");
        if (!token) return;
        const res = await apiFetch("/api/me", {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) return;
        const currentUser = (await res.json()) as User;
        const currentUserId = currentUser.id ?? currentUser._id;
        if (currentUserId && String(currentUserId) === String(userId)) {
          setUser(currentUser);
        }
      } catch (e) {
        console.error("Could not load the signed-in user after login.", e);
      }
    })();
    return true;
  };

  const refreshUser = async () => {
    try {
      const token = localStorage.getItem("auth_token");
      if (!token) return;
      const res = await apiFetch("/api/me", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const updated = await res.json();
        saveUser(updated as User);
        setUser(updated as User);
      }
    } catch (e) {
      console.error("refreshUser failed", e);
    }
  };

  const logout = () => {
    try {
      if (user) {
        (async () => {
          try {
            await apiFetch("/api/erp-events", {
              quiet: true, method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                type: "logout",
                userId: user.id || user._id,
                email: user.email,
                adminName: user.name,
                details: { message: "User logged out" },
              }),
            });
          } catch (e) {}
        })();
      }
    } catch (e) {}

    setUser(null);
    forgetUser();
    try {
      sessionStorage.removeItem("userId");
    } catch (e) {}
    try {
      localStorage.removeItem("auth_token");
    } catch (e) {}

    try {
      router.replace("/login");

      try {
        (router as any).refresh();
      } catch (e) {}
    } catch (e) {
      try {
        router.push("/login");
      } catch (er) {}
    }
  };

  if (!publicRoutes.includes(pathname) && (loading || !user)) {
    return <AppShellSkeleton />;
  }

  return (
    <AuthContext.Provider value={{ user, login, logout, loading: loading, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
