"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useSyncExternalStore,
  type ReactNode,
} from "react";

import { M3IconButton } from "./M3IconButton";

export type ThemeMode = "system" | "light" | "dark";

const STORAGE_KEY = "bloomstack-theme";
const themeListeners = new Set<() => void>();

function readStoredTheme(): ThemeMode {
  if (typeof window === "undefined") return "system";
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === "light" || raw === "dark" || raw === "system") {
      return raw;
    }
  } catch {
    // Ignore storage access restrictions.
  }
  return "system";
}

function applyDocumentTheme(mode: ThemeMode): void {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  if (mode === "light" || mode === "dark") {
    root.dataset.theme = mode;
  } else {
    delete root.dataset.theme;
  }
}

function subscribeTheme(listener: () => void): () => void {
  themeListeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY) {
      applyDocumentTheme(readStoredTheme());
      listener();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    themeListeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

function updateStoredTheme(mode: ThemeMode): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, mode);
  } catch {
    // Ignore storage access restrictions.
  }
  applyDocumentTheme(mode);
  for (const listener of themeListeners) {
    listener();
  }
}

interface ThemeContextValue {
  mode: ThemeMode;
  setMode: (mode: ThemeMode) => void;
  cycleMode: () => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const mode = useSyncExternalStore(
    subscribeTheme,
    readStoredTheme,
    () => "system" as const,
  );

  useEffect(() => {
    applyDocumentTheme(mode);
  }, [mode]);

  const setMode = useCallback((next: ThemeMode) => {
    updateStoredTheme(next);
  }, []);

  const cycleMode = useCallback(() => {
    const order: readonly ThemeMode[] = ["system", "light", "dark"];
    const next = order[(order.indexOf(mode) + 1) % order.length];
    updateStoredTheme(next);
  }, [mode]);

  return (
    <ThemeContext.Provider value={{ mode, setMode, cycleMode }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useM3Theme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error("useM3Theme must be used inside ThemeProvider");
  }
  return ctx;
}

const modeIcons: Record<ThemeMode, string> = {
  system: "brightness_medium",
  light: "light_mode",
  dark: "dark_mode",
};

export function M3ThemeToggle({
  labels = {
    system: "Theme: System default (switch to light)",
    light: "Theme: Light mode (switch to dark)",
    dark: "Theme: Dark mode (switch to system)",
  },
}: {
  labels?: Record<ThemeMode, string>;
}) {
  const { mode, cycleMode } = useM3Theme();
  const label = labels[mode];

  return (
    <M3IconButton
      icon={modeIcons[mode]}
      ariaLabel={label}
      title={label}
      onClick={cycleMode}
    />
  );
}
