"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

const DEMO_SESSION_KEY = "orcapedia-demo-session";
const CACHE_TTL_MS = 3000;

let cachedStatus: { pathname: string; authenticated: boolean; checkedAt: number } | null = null;
let inflightRequest: { pathname: string; promise: Promise<boolean> } | null = null;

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

async function fetchAuthStatus(pathname: string, force = false): Promise<boolean> {
  const now = Date.now();
  if (
    !force &&
    cachedStatus &&
    cachedStatus.pathname === pathname &&
    now - cachedStatus.checkedAt < CACHE_TTL_MS
  ) {
    return cachedStatus.authenticated;
  }

  if (!force && inflightRequest && inflightRequest.pathname === pathname) {
    return inflightRequest.promise;
  }

  const promise = (async () => {
    try {
      const res = await fetch("/api/auth/session", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as { authenticated?: boolean };
        const authenticated = Boolean(data?.authenticated);
        cachedStatus = { pathname, authenticated, checkedAt: Date.now() };
        return authenticated;
      }
    } catch {
      // Fallback ke sesi demo lokal bila request gagal
    }
    const fallback = hasValidDemoSession();
    cachedStatus = { pathname, authenticated: fallback, checkedAt: Date.now() };
    return fallback;
  })();

  inflightRequest = { pathname, promise };

  try {
    return await promise;
  } finally {
    if (inflightRequest?.promise === promise) {
      inflightRequest = null;
    }
  }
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
      const authenticated = await fetchAuthStatus(pathname, force);
      if (!cancelled) {
        setIsAuthenticated(authenticated);
      }
    };

    sync(false);

    const handleFocus = () => {
      sync(true);
    };

    window.addEventListener("focus", handleFocus);
    return () => {
      cancelled = true;
      window.removeEventListener("focus", handleFocus);
    };
  }, [pathname]);

  return isAuthenticated;
}
