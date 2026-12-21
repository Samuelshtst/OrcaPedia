"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

const DEMO_SESSION_KEY = "orcapedia-demo-session";
const CACHE_TTL_MS = 3000;

export type AuthSessionUser = {
  id: string;
  fullName: string;
  contactValue: string;
  role: string;
};

export type AuthSessionState = {
  loading: boolean;
  authenticated: boolean;
  user: AuthSessionUser | null;
  isStaff: boolean;
};

const STAFF_ROLES = new Set([
  "ADMIN",
  "CONTENT_MANAGER",
  "REVIEWER",
  "PAYMENT_OPS",
]);

export function isStaffRole(role: string | null | undefined): boolean {
  if (!role) return false;
  return STAFF_ROLES.has(role.toUpperCase());
}

type CachedSession = {
  pathname: string;
  authenticated: boolean;
  user: AuthSessionUser | null;
  checkedAt: number;
};

let cachedSession: CachedSession | null = null;
let inflightSession: {
  pathname: string;
  promise: Promise<{ authenticated: boolean; user: AuthSessionUser | null }>;
} | null = null;

const AUTH_UPDATED_EVENT = "orcapedia:auth-updated";

export function invalidateAuthSessionCache(): void {
  cachedSession = null;
  inflightSession = null;
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(AUTH_UPDATED_EVENT));
  }
}

function hasValidDemoSession(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const raw = window.sessionStorage.getItem(DEMO_SESSION_KEY);
    if (!raw) return false;
    const parsed = JSON.parse(raw) as { expiresAt?: number };
    return typeof parsed.expiresAt === "number" && parsed.expiresAt > Date.now();
  } catch {
    return false;
  }
}

async function fetchAuthSession(
  pathname: string,
  force = false
): Promise<{ authenticated: boolean; user: AuthSessionUser | null }> {
  const now = Date.now();
  if (
    !force &&
    cachedSession &&
    cachedSession.pathname === pathname &&
    now - cachedSession.checkedAt < CACHE_TTL_MS
  ) {
    return {
      authenticated: cachedSession.authenticated,
      user: cachedSession.user,
    };
  }

  if (!force && inflightSession && inflightSession.pathname === pathname) {
    return inflightSession.promise;
  }

  const promise = (async () => {
    try {
      const res = await fetch("/api/auth/session", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as {
          authenticated?: boolean;
          user?: Partial<AuthSessionUser> | null;
        };
        const authenticated = Boolean(data?.authenticated);
        const user: AuthSessionUser | null =
          authenticated && data.user?.id && data.user?.fullName
            ? {
                id: String(data.user.id),
                fullName: String(data.user.fullName),
                contactValue: String(data.user.contactValue ?? ""),
                role: String(data.user.role ?? "USER"),
              }
            : null;
        cachedSession = {
          pathname,
          authenticated,
          user,
          checkedAt: Date.now(),
        };
        return { authenticated, user };
      }
    } catch {
      // Abaikan gangguan jaringan; fallback ke sesi lokal
    }
    const fallback = hasValidDemoSession();
    cachedSession = {
      pathname,
      authenticated: fallback,
      user: null,
      checkedAt: Date.now(),
    };
    return { authenticated: fallback, user: null };
  })();

  inflightSession = { pathname, promise };

  try {
    return await promise;
  } finally {
    if (inflightSession?.promise === promise) {
      inflightSession = null;
    }
  }
}

export function useAuthSession(): AuthSessionState {
  const pathname = usePathname() ?? "/";
  const [state, setState] = useState<AuthSessionState>({
    loading: true,
    authenticated: false,
    user: null,
    isStaff: false,
  });

  useEffect(() => {
    let cancelled = false;

    const sync = async (force = false) => {
      const result = await fetchAuthSession(pathname, force);
      if (!cancelled) {
        setState({
          loading: false,
          authenticated: result.authenticated,
          user: result.user,
          isStaff: isStaffRole(result.user?.role),
        });
      }
    };

    void sync(false);

    const handleFocus = () => {
      void sync(true);
    };

    window.addEventListener("focus", handleFocus);
    window.addEventListener(AUTH_UPDATED_EVENT, handleFocus);
    return () => {
      cancelled = true;
      window.removeEventListener("focus", handleFocus);
      window.removeEventListener(AUTH_UPDATED_EVENT, handleFocus);
    };
  }, [pathname]);

  return state;
}

export function useAuthStatus(): boolean {
  const pathname = usePathname() ?? "/";
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    let cancelled = false;

    if (hasValidDemoSession()) {
      setIsAuthenticated(true);
    }

    const sync = async (force = false) => {
      const result = await fetchAuthSession(pathname, force);
      if (!cancelled) {
        setIsAuthenticated(result.authenticated);
      }
    };

    void sync(false);

    const handleFocus = () => {
      void sync(true);
    };

    window.addEventListener("focus", handleFocus);
    window.addEventListener(AUTH_UPDATED_EVENT, handleFocus);
    return () => {
      cancelled = true;
      window.removeEventListener("focus", handleFocus);
      window.removeEventListener(AUTH_UPDATED_EVENT, handleFocus);
    };
  }, [pathname]);

  return isAuthenticated;
}
