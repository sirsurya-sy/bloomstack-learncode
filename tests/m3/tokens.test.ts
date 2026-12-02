import { describe, expect, it } from "vitest";

import {
  BLOOM_SOURCE_COLOR,
  formatM3ThemeCss,
  generateM3ColorTokens,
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
});
