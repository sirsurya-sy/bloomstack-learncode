import {
  argbFromHex,
  Hct,
  hexFromArgb,
  MaterialDynamicColors,
  SchemeTonalSpot,
} from "@material/material-color-utilities";

import { BLOOM_SOURCE_COLOR } from "./presets";

export {
  BLOOM_SOURCE_COLOR,
  M3_THEME_PRESETS,
  normalizeHexColor,
  type M3ThemePreset,
} from "./presets";

const colorRoleGetters = {
  background: MaterialDynamicColors.background,
  "on-background": MaterialDynamicColors.onBackground,
  surface: MaterialDynamicColors.surface,
  "surface-dim": MaterialDynamicColors.surfaceDim,
  "surface-bright": MaterialDynamicColors.surfaceBright,
  "surface-container-lowest": MaterialDynamicColors.surfaceContainerLowest,
  "surface-container-low": MaterialDynamicColors.surfaceContainerLow,
  "surface-container": MaterialDynamicColors.surfaceContainer,
  "surface-container-high": MaterialDynamicColors.surfaceContainerHigh,
  "surface-container-highest": MaterialDynamicColors.surfaceContainerHighest,
  "on-surface": MaterialDynamicColors.onSurface,
  "surface-variant": MaterialDynamicColors.surfaceVariant,
  "on-surface-variant": MaterialDynamicColors.onSurfaceVariant,
  "inverse-surface": MaterialDynamicColors.inverseSurface,
  "inverse-on-surface": MaterialDynamicColors.inverseOnSurface,
  outline: MaterialDynamicColors.outline,
  "outline-variant": MaterialDynamicColors.outlineVariant,
  shadow: MaterialDynamicColors.shadow,
  scrim: MaterialDynamicColors.scrim,
  "surface-tint": MaterialDynamicColors.surfaceTint,
  primary: MaterialDynamicColors.primary,
  "on-primary": MaterialDynamicColors.onPrimary,
  "primary-container": MaterialDynamicColors.primaryContainer,
  "on-primary-container": MaterialDynamicColors.onPrimaryContainer,
  "inverse-primary": MaterialDynamicColors.inversePrimary,
  secondary: MaterialDynamicColors.secondary,
  "on-secondary": MaterialDynamicColors.onSecondary,
  "secondary-container": MaterialDynamicColors.secondaryContainer,
  "on-secondary-container": MaterialDynamicColors.onSecondaryContainer,
  tertiary: MaterialDynamicColors.tertiary,
  "on-tertiary": MaterialDynamicColors.onTertiary,
  "tertiary-container": MaterialDynamicColors.tertiaryContainer,
  "on-tertiary-container": MaterialDynamicColors.onTertiaryContainer,
  error: MaterialDynamicColors.error,
  "on-error": MaterialDynamicColors.onError,
  "error-container": MaterialDynamicColors.errorContainer,
  "on-error-container": MaterialDynamicColors.onErrorContainer,
} as const;

export type M3ColorRole = keyof typeof colorRoleGetters;
export type M3ColorTokenMap = Record<M3ColorRole, string>;

/**
 * Generates Material 3 semantic color tokens from a single hex source color
 * using SchemeTonalSpot (Material You default) and MaterialDynamicColors.
 */
export function generateM3ColorTokens(
  sourceHex: string = BLOOM_SOURCE_COLOR,
  isDark: boolean = false,
  contrastLevel: number = 0,
): M3ColorTokenMap {
  const scheme = new SchemeTonalSpot(
    Hct.fromInt(argbFromHex(sourceHex)),
    isDark,
    contrastLevel,
  );

  const tokens = {} as M3ColorTokenMap;
  for (const [role, dynamicColor] of Object.entries(colorRoleGetters)) {
    tokens[role as M3ColorRole] = hexFromArgb(dynamicColor.getArgb(scheme));
  }
  return tokens;
}

function serializeDeclarations(tokens: M3ColorTokenMap): string {
  return Object.entries(tokens)
    .map(([role, hex]) => `  --md-sys-color-${role}: ${hex};`)
    .join("\n");
}

const defaultThemeCssCache = new Map<string, string>();

/**
 * Produces CSS custom property blocks for light, dark, and system preference
 * color schemes without duplicating literal hex colors in component styles.
 */
export function formatM3ThemeCss(sourceHex: string = BLOOM_SOURCE_COLOR): string {
  const cached = defaultThemeCssCache.get(sourceHex);
  if (cached) return cached;

  const light = generateM3ColorTokens(sourceHex, false);
  const dark = generateM3ColorTokens(sourceHex, true);
  const lightDecls = serializeDeclarations(light);
  const darkDecls = serializeDeclarations(dark);

  const css = [
    `:root, [data-theme="light"] {\n  color-scheme: light;\n${lightDecls}\n}`,
    `[data-theme="dark"] {\n  color-scheme: dark;\n${darkDecls}\n}`,
    `@media (prefers-color-scheme: dark) {\n  :root:not([data-theme="light"]) {\n    color-scheme: dark;\n${darkDecls}\n  }\n}`,
  ].join("\n\n");

  defaultThemeCssCache.set(sourceHex, css);
  return css;
}
