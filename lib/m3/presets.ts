export const BLOOM_SOURCE_COLOR = "#356A45";

export interface M3ThemePreset {
  id: string;
  hex: string;
  labelEn: string;
  labelId: string;
}

export const M3_THEME_PRESETS: readonly M3ThemePreset[] = [
  { id: "bloom", hex: "#356A45", labelEn: "Bloom Green", labelId: "Hijau Bloom" },
  { id: "ocean", hex: "#2563EB", labelEn: "Ocean Blue", labelId: "Biru Laut" },
  { id: "indigo", hex: "#6D5BD0", labelEn: "Royal Indigo", labelId: "Indigo" },
  { id: "teal", hex: "#0F766E", labelEn: "Lagoon Teal", labelId: "Teal Laguna" },
  { id: "amber", hex: "#B07219", labelEn: "Solar Amber", labelId: "Amber Hangat" },
  { id: "terracotta", hex: "#B84A39", labelEn: "Terracotta", labelId: "Terakota" },
  { id: "berry", hex: "#B8336A", labelEn: "Wild Berry", labelId: "Beri" },
] as const;

const HEX_COLOR_RE = /^#[0-9a-f]{6}$/i;

/**
 * Validates and normalizes a 6-digit hex seed color (#RRGGBB). Returns null
 * when input is malformed so untrusted storage values can never break HCT math.
 */
export function normalizeHexColor(value: string | null | undefined): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (!HEX_COLOR_RE.test(trimmed)) return null;
  return trimmed.toUpperCase();
}
