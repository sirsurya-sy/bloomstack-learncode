"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";

import type { Dictionary } from "@/lib/i18n/dictionaries";
import type { Locale } from "@/lib/i18n/locales";
import { BLOOM_SOURCE_COLOR, normalizeHexColor } from "@/lib/m3/presets";

import { M3ColorSwatchRow } from "./M3ColorSwatchRow";
import { M3Icon } from "./M3Icon";

export type ThemeMode = "system" | "light" | "dark";

const MODE_STORAGE_KEY = "bloomstack-theme";
const COLOR_STORAGE_KEY = "bloomstack-source-color";
const CSS_STORAGE_KEY = "bloomstack-theme-css";
const CSS_COLOR_STORAGE_KEY = "bloomstack-theme-css-color";
const CUSTOM_STYLE_ID = "m3-theme-custom";

const themeListeners = new Set<() => void>();
const colorListeners = new Set<() => void>();
const themeCssMemoryCache = new Map<string, string>();
let pendingColorFrame: number | null = null;

function readStoredTheme(): ThemeMode {
  if (typeof window === "undefined") return "system";
  try {
    const raw = window.localStorage.getItem(MODE_STORAGE_KEY);
    if (raw === "light" || raw === "dark" || raw === "system") {
      return raw;
    }
  } catch {
    // Ignore storage access restrictions.
  }
  return "system";
}

function readStoredSourceColor(): string {
  if (typeof window === "undefined") return BLOOM_SOURCE_COLOR;
  try {
    const raw = window.localStorage.getItem(COLOR_STORAGE_KEY);
    return normalizeHexColor(raw) ?? BLOOM_SOURCE_COLOR;
  } catch {
    // Ignore storage access restrictions.
  }
  return BLOOM_SOURCE_COLOR;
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

function writeCustomThemeCss(css: string | null): void {
  if (typeof document === "undefined") return;
  const existing = document.getElementById(CUSTOM_STYLE_ID);
  if (!css) {
    existing?.remove();
    return;
  }
  const styleEl = existing ?? document.createElement("style");
  if (!existing) {
    styleEl.id = CUSTOM_STYLE_ID;
    document.head.appendChild(styleEl);
  }
  styleEl.textContent = css;
}

async function applyDocumentSourceColor(hex: string): Promise<void> {
  if (typeof document === "undefined") return;

  if (hex === BLOOM_SOURCE_COLOR) {
    writeCustomThemeCss(null);
    try {
      window.localStorage.removeItem(COLOR_STORAGE_KEY);
      window.localStorage.removeItem(CSS_STORAGE_KEY);
      window.localStorage.removeItem(CSS_COLOR_STORAGE_KEY);
    } catch {
      // Ignore storage access restrictions.
    }
    document.documentElement.dataset.sourceColor = hex;
    return;
  }

  let css = themeCssMemoryCache.get(hex);
  if (!css) {
    const { formatM3ThemeCss } = await import("@/lib/m3/tokens");
    css = formatM3ThemeCss(hex);
    themeCssMemoryCache.set(hex, css);
  }

  writeCustomThemeCss(css);
  try {
    window.localStorage.setItem(COLOR_STORAGE_KEY, hex);
    window.localStorage.setItem(CSS_STORAGE_KEY, css);
    window.localStorage.setItem(CSS_COLOR_STORAGE_KEY, hex);
  } catch {
    // Ignore storage access restrictions.
  }
  document.documentElement.dataset.sourceColor = hex;
}

function subscribeTheme(listener: () => void): () => void {
  themeListeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key === MODE_STORAGE_KEY) {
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

function subscribeSourceColor(listener: () => void): () => void {
  colorListeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key === COLOR_STORAGE_KEY) {
      const next = readStoredSourceColor();
      void applyDocumentSourceColor(next);
      listener();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    colorListeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

function updateStoredTheme(mode: ThemeMode): void {
  try {
    window.localStorage.setItem(MODE_STORAGE_KEY, mode);
  } catch {
    // Ignore storage access restrictions.
  }
  applyDocumentTheme(mode);
  for (const listener of themeListeners) {
    listener();
  }
}

function updateStoredSourceColor(hex: string): void {
  const normalized = normalizeHexColor(hex) ?? BLOOM_SOURCE_COLOR;

  try {
    if (normalized === BLOOM_SOURCE_COLOR) {
      window.localStorage.removeItem(COLOR_STORAGE_KEY);
      window.localStorage.removeItem(CSS_STORAGE_KEY);
      window.localStorage.removeItem(CSS_COLOR_STORAGE_KEY);
    } else {
      window.localStorage.setItem(COLOR_STORAGE_KEY, normalized);
      if (window.localStorage.getItem(CSS_COLOR_STORAGE_KEY) !== normalized) {
        window.localStorage.removeItem(CSS_STORAGE_KEY);
        window.localStorage.removeItem(CSS_COLOR_STORAGE_KEY);
      }
    }
  } catch {
    // Ignore storage access restrictions.
  }

  for (const listener of colorListeners) {
    listener();
  }

  if (typeof window !== "undefined") {
    if (pendingColorFrame !== null) {
      window.cancelAnimationFrame(pendingColorFrame);
    }
    pendingColorFrame = window.requestAnimationFrame(() => {
      pendingColorFrame = null;
      void applyDocumentSourceColor(normalized);
    });
  }
}

interface ThemeContextValue {
  mode: ThemeMode;
  sourceColor: string;
  setMode: (mode: ThemeMode) => void;
  setSourceColor: (hex: string) => void;
  resetSourceColor: () => void;
  cycleMode: () => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const mode = useSyncExternalStore(
    subscribeTheme,
    readStoredTheme,
    () => "system" as const,
  );
  const sourceColor = useSyncExternalStore(
    subscribeSourceColor,
    readStoredSourceColor,
    () => BLOOM_SOURCE_COLOR,
  );

  useEffect(() => {
    applyDocumentTheme(mode);
  }, [mode]);

  useEffect(() => {
    if (sourceColor !== BLOOM_SOURCE_COLOR) {
      const memCss = themeCssMemoryCache.get(sourceColor);
      if (memCss) {
        writeCustomThemeCss(memCss);
        document.documentElement.dataset.sourceColor = sourceColor;
        return;
      }

      let storedCss: string | null = null;
      let storedCssColor: string | null = null;
      try {
        storedCss = window.localStorage.getItem(CSS_STORAGE_KEY);
        storedCssColor = window.localStorage.getItem(CSS_COLOR_STORAGE_KEY);
      } catch {
        storedCss = null;
        storedCssColor = null;
      }

      if (storedCss && (!storedCssColor || storedCssColor === sourceColor)) {
        themeCssMemoryCache.set(sourceColor, storedCss);
        writeCustomThemeCss(storedCss);
        document.documentElement.dataset.sourceColor = sourceColor;
      } else {
        void applyDocumentSourceColor(sourceColor);
      }
    }
  }, [sourceColor]);

  const setMode = useCallback((next: ThemeMode) => {
    updateStoredTheme(next);
  }, []);

  const setSourceColor = useCallback((nextHex: string) => {
    updateStoredSourceColor(nextHex);
  }, []);

  const resetSourceColor = useCallback(() => {
    updateStoredSourceColor(BLOOM_SOURCE_COLOR);
  }, []);

  const cycleMode = useCallback(() => {
    const order: readonly ThemeMode[] = ["system", "light", "dark"];
    const next = order[(order.indexOf(mode) + 1) % order.length];
    updateStoredTheme(next);
  }, [mode]);

  return (
    <ThemeContext.Provider
      value={{
        mode,
        sourceColor,
        setMode,
        setSourceColor,
        resetSourceColor,
        cycleMode,
      }}
    >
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

const defaultThemeLabels: Dictionary["theme"] = {
  system: "Theme: System default (switch to light)",
  light: "Theme: Light mode (switch to dark)",
  dark: "Theme: Dark mode (switch to system)",
  menuButtonLabel: "Theme & color settings",
  appearanceHeading: "Appearance",
  modeSystemShort: "System",
  modeLightShort: "Light",
  modeDarkShort: "Dark",
  paletteHeading: "Theme color",
  customColorLabel: "Custom accent hex color",
  resetColorLabel: "Reset to Bloom green",
};

export function M3ThemeToggle({
  locale = "en",
  labels,
}: {
  locale?: Locale;
  labels?: Partial<Dictionary["theme"]>;
}) {
  const { mode, sourceColor, setMode, setSourceColor, resetSourceColor } =
    useM3Theme();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const mergedLabels = { ...defaultThemeLabels, ...labels };

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };

    window.addEventListener("pointerdown", handlePointerDown);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const appearanceOptions: readonly {
    id: ThemeMode;
    label: string;
    icon: string;
  }[] = [
    { id: "system", label: mergedLabels.modeSystemShort, icon: "brightness_medium" },
    { id: "light", label: mergedLabels.modeLightShort, icon: "light_mode" },
    { id: "dark", label: mergedLabels.modeDarkShort, icon: "dark_mode" },
  ];

  const isCustomColor = sourceColor !== BLOOM_SOURCE_COLOR;

  return (
    <div ref={containerRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={mergedLabels[mode]}
        title={mergedLabels.menuButtonLabel}
        onClick={() => setOpen((prev) => !prev)}
        className="inline-flex h-10 items-center gap-1.5 rounded-full border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface)] px-3 text-sm font-medium text-[var(--md-sys-color-on-surface)] transition-[background-color,transform] duration-150 ease-out hover:bg-[var(--md-sys-color-surface-container-high)] active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--md-sys-color-primary)]"
      >
        <span
          aria-hidden="true"
          className="h-3.5 w-3.5 shrink-0 rounded-full border border-[var(--md-sys-color-outline)]/40 shadow-xs"
          style={{ backgroundColor: sourceColor }}
        />
        <M3Icon name={modeIcons[mode]} className="text-[20px]" />
      </button>

      {open ? (
        <div
          role="menu"
          aria-label={mergedLabels.menuButtonLabel}
          className="m3-popover-enter absolute top-full right-0 z-50 mt-2 w-[312px] max-w-[calc(100vw-1.5rem)] rounded-[24px] border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container-high)] p-4 text-[var(--md-sys-color-on-surface)] shadow-xl"
        >
          <div className="space-y-4">
            <div className="space-y-2">
              <p className="md-typescale-label-medium font-semibold text-[var(--md-sys-color-on-surface-variant)]">
                {mergedLabels.appearanceHeading}
              </p>
              <div className="grid grid-cols-3 gap-1.5">
                {appearanceOptions.map((option) => {
                  const active = mode === option.id;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      role="menuitemradio"
                      aria-checked={active}
                      onClick={() => setMode(option.id)}
                      className={`flex flex-col items-center justify-center gap-1 rounded-2xl px-2 py-2.5 text-xs font-medium transition-[background-color,color,transform] duration-150 ease-out active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--md-sys-color-primary)] ${
                        active
                          ? "bg-[var(--md-sys-color-secondary-container)] font-semibold text-[var(--md-sys-color-on-secondary-container)]"
                          : "bg-[var(--md-sys-color-surface-container-low)] text-[var(--md-sys-color-on-surface-variant)] hover:bg-[var(--md-sys-color-surface)]"
                      }`}
                    >
                      <M3Icon name={option.icon} className="text-[18px]" />
                      <span>{option.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="h-px bg-[var(--md-sys-color-outline-variant)]/60" />

            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <p className="md-typescale-label-medium font-semibold text-[var(--md-sys-color-on-surface-variant)]">
                  {mergedLabels.paletteHeading}
                </p>
                <div className="flex items-center gap-1.5">
                  <span className="font-mono text-[11px] text-[var(--md-sys-color-on-surface-variant)]">
                    {sourceColor}
                  </span>
                  {isCustomColor ? (
                    <button
                      type="button"
                      onClick={resetSourceColor}
                      aria-label={mergedLabels.resetColorLabel}
                      title={mergedLabels.resetColorLabel}
                      className="inline-flex h-6 w-6 items-center justify-center rounded-full text-[var(--md-sys-color-primary)] hover:bg-[var(--md-sys-color-surface-container)] focus-visible:outline-2 focus-visible:outline-[var(--md-sys-color-primary)]"
                    >
                      <M3Icon name="restart_alt" className="text-[16px]" />
                    </button>
                  ) : null}
                </div>
              </div>

              <M3ColorSwatchRow
                locale={locale}
                sourceColor={sourceColor}
                customColorLabel={mergedLabels.customColorLabel}
                onSelectColor={setSourceColor}
              />
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
