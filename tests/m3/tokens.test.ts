import { describe, expect, it } from "vitest";

import {
  BLOOM_SOURCE_COLOR,
  M3_THEME_PRESETS,
  formatM3ThemeCss,
  generateM3ColorTokens,
  normalizeHexColor,
} from "@/lib/m3/tokens";

describe("M3 color token generation", () => {
  it("uses Bloom green #356A45 as the canonical source color", () => {
    expect(BLOOM_SOURCE_COLOR).toBe("#356A45");
  });

  it("generates complete semantic light and dark token maps", () => {
    const light = generateM3ColorTokens(BLOOM_SOURCE_COLOR, false);
    const dark = generateM3ColorTokens(BLOOM_SOURCE_COLOR, true);

    const requiredKeys = [
      "primary",
      "on-primary",
      "primary-container",
      "on-primary-container",
      "secondary",
      "secondary-container",
      "tertiary",
      "tertiary-container",
      "background",
      "on-background",
      "surface",
      "surface-container",
      "surface-container-low",
      "surface-container-high",
      "surface-container-highest",
      "on-surface",
      "on-surface-variant",
      "outline",
      "outline-variant",
      "error",
      "on-error",
      "inverse-surface",
      "inverse-on-surface",
    ] as const;

    for (const key of requiredKeys) {
      expect(light[key]).toMatch(/^#[0-9a-f]{6}$/i);
      expect(dark[key]).toMatch(/^#[0-9a-f]{6}$/i);
    }

    expect(light.background.toLowerCase()).not.toBe(dark.background.toLowerCase());
    expect(light.primary.toLowerCase()).not.toBe(dark.primary.toLowerCase());
  });

  it("formats light, dark, and prefers-color-scheme CSS rules", () => {
    const css = formatM3ThemeCss(BLOOM_SOURCE_COLOR);

    expect(css).toContain("--md-sys-color-primary:");
    expect(css).toContain('[data-theme="dark"]');
    expect(css).toContain('[data-theme="light"]');
    expect(css).toContain("prefers-color-scheme: dark");
  });

  it("exposes distinct preset seeds that generate valid M3 token palettes", () => {
    expect(M3_THEME_PRESETS[0]?.hex).toBe(BLOOM_SOURCE_COLOR);
    const seen = new Set<string>();
    for (const preset of M3_THEME_PRESETS) {
      expect(normalizeHexColor(preset.hex)).toBe(preset.hex);
      expect(preset.labelEn.length).toBeGreaterThan(0);
      expect(preset.labelId.length).toBeGreaterThan(0);
      expect(seen.has(preset.hex)).toBe(false);
      seen.add(preset.hex);

      const tokens = generateM3ColorTokens(preset.hex, false);
      expect(tokens.primary).toMatch(/^#[0-9a-f]{6}$/i);
    }
  });

  it("validates and normalizes hex source colors safely", () => {
    expect(normalizeHexColor(" #2563eb ")).toBe("#2563EB");
    expect(normalizeHexColor("#b8336a")).toBe("#B8336A");
    expect(normalizeHexColor("#fff")).toBeNull();
    expect(normalizeHexColor("rgb(0,0,0)")).toBeNull();
    expect(normalizeHexColor("#12345G")).toBeNull();
    expect(normalizeHexColor(null)).toBeNull();
  });
});
