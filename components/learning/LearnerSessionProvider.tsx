"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

import type { AuthUser } from "@/lib/auth/types";

export interface LearnerSessionContextValue {
  user: AuthUser | null;
  loading: boolean;
  refreshSession: () => Promise<void>;
}

const LearnerSessionContext = createContext<LearnerSessionContextValue>({
  user: null,
  loading: false,
  refreshSession: async () => {},
});

/**
 * Provides client-side learner session state fetched from /api/auth/me
 * so public layouts keep full SSG/ISR compatibility without reading cookies on layout render.
 */
export function LearnerSessionProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshSession = useCallback(async () => {
    try {
      const response = await fetch("/api/auth/me", {
        method: "GET",
        cache: "no-store",
      });
      if (!response.ok) {
        setUser(null);
        return;
      }
      const data = (await response.json()) as { user?: AuthUser | null };
      setUser(data.user ?? null);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/auth/me", {
      method: "GET",
      cache: "no-store",
    })
      .then((res) => (res.ok ? res.json() : { user: null }))
      .then((data: { user?: AuthUser | null }) => {
        if (!active) return;
        setUser(data.user ?? null);
      })
      .catch(() => {
        if (!active) return;
        setUser(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <LearnerSessionContext.Provider value={{ user, loading, refreshSession }}>
      {children}
    </LearnerSessionContext.Provider>
  );
}

export function useLearnerSession(): LearnerSessionContextValue {
  return useContext(LearnerSessionContext);
}
