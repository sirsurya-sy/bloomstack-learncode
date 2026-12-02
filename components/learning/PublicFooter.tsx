"use client";

import Link from "next/link";
import { useRef } from "react";

import {
  BloomLogoMark,
  M3ColorSwatchRow,
  M3Icon,
  useM3Theme,
} from "@/components/m3";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import type { Locale } from "@/lib/i18n/locales";
import { localePath } from "@/lib/i18n/routing";
import { BLOOM_SOURCE_COLOR, M3_THEME_PRESETS } from "@/lib/m3/presets";

import { FooterMouseTrail } from "./FooterMouseTrail";

interface PublicFooterProps {
  locale: Locale;
  dictionary: Dictionary;
}

/**
 * Interactive Material You footer with a dynamic cursor-tracking canvas trail
 * and synchronized theme color swatches.
 */
export function PublicFooter({ locale, dictionary }: PublicFooterProps) {
  const footerRef = useRef<HTMLElement | null>(null);
  const { sourceColor, setSourceColor, resetSourceColor } = useM3Theme();

  const activePreset = M3_THEME_PRESETS.find((preset) => preset.hex === sourceColor);
  const activeColorName = activePreset
    ? locale === "id"
      ? activePreset.labelId
      : activePreset.labelEn
    : sourceColor;

  const links = [
    { label: dictionary.nav.home, href: localePath(locale, "/") },
    { label: dictionary.nav.learn, href: localePath(locale, "/learn") },
    { label: dictionary.nav.paths, href: localePath(locale, "/paths") },
    { label: dictionary.nav.search, href: localePath(locale, "/search") },
    { label: dictionary.nav.playground, href: localePath(locale, "/playground") },
  ] as const;

  const isCustomColor = sourceColor !== BLOOM_SOURCE_COLOR;

  return (
    <footer
      ref={footerRef}
      className="relative overflow-hidden rounded-[28px] border border-[var(--md-sys-color-outline-variant)]/75 bg-[var(--md-sys-color-surface-container-low)] px-6 py-8 text-[var(--md-sys-color-on-surface)] sm:px-8 sm:py-10"
    >
      <FooterMouseTrail containerRef={footerRef} />

      <div className="relative z-10 flex flex-col gap-8">
        <div className="grid gap-8 lg:grid-cols-[1.1fr_0.75fr_1.35fr] lg:items-start">
          <div className="space-y-4">
            <div className="flex items-center gap-2.5">
              <BloomLogoMark size={28} className="h-7 w-7 shrink-0" />
              <span className="md-typescale-title-large font-semibold tracking-tight text-[var(--md-sys-color-primary)]">
                {dictionary.brand.name}
              </span>
            </div>

            <p className="md-typescale-body-medium max-w-md text-[var(--md-sys-color-on-surface-variant)]">
              {dictionary.brand.tagline}
            </p>

            <div className="inline-flex max-w-full items-center gap-2 rounded-full border border-[var(--md-sys-color-outline-variant)]/80 bg-[var(--md-sys-color-surface)]/90 px-3.5 py-1.5 text-xs font-medium text-[var(--md-sys-color-on-surface)] backdrop-blur-xs">
              <span
                aria-hidden="true"
                className="h-2.5 w-2.5 shrink-0 rounded-full bg-[var(--md-sys-color-primary)]"
              />
              <span>{dictionary.footer.interactiveHint}</span>
            </div>
          </div>

          <nav
            aria-label={dictionary.footer.navigationHeading}
            className="space-y-3"
          >
            <p className="md-typescale-label-medium font-semibold uppercase tracking-wider text-[var(--md-sys-color-on-surface-variant)]">
              {dictionary.footer.navigationHeading}
            </p>
            <ul className="grid grid-cols-2 gap-1.5 sm:max-w-xs">
              {links.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="inline-flex min-h-[36px] items-center rounded-full px-3 py-1.5 text-sm font-medium text-[var(--md-sys-color-on-surface)] transition-colors duration-150 hover:bg-[var(--md-sys-color-surface)]/85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--md-sys-color-primary)]"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className="space-y-3 rounded-[22px] border border-[var(--md-sys-color-outline-variant)]/80 bg-[var(--md-sys-color-surface)]/90 p-4 backdrop-blur-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <M3Icon
                  name="palette"
                  className="text-[18px] text-[var(--md-sys-color-primary)]"
                />
                <span className="md-typescale-label-large font-semibold text-[var(--md-sys-color-on-surface)]">
                  {dictionary.footer.activeThemeLabel}
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                <span className="rounded-full bg-[var(--md-sys-color-secondary-container)] px-2.5 py-0.5 text-xs font-medium text-[var(--md-sys-color-on-secondary-container)]">
                  {activeColorName}
                </span>
                {isCustomColor ? (
                  <button
                    type="button"
                    onClick={resetSourceColor}
                    aria-label={dictionary.theme.resetColorLabel}
                    title={dictionary.theme.resetColorLabel}
                    className="inline-flex h-7 w-7 items-center justify-center rounded-full text-[var(--md-sys-color-primary)] hover:bg-[var(--md-sys-color-surface-container)] focus-visible:outline-2 focus-visible:outline-[var(--md-sys-color-primary)]"
                  >
                    <M3Icon name="restart_alt" className="text-[16px]" />
                  </button>
                ) : null}
              </div>
            </div>

            <M3ColorSwatchRow
              locale={locale}
              sourceColor={sourceColor}
              customColorLabel={dictionary.theme.customColorLabel}
              onSelectColor={setSourceColor}
              ringOffsetClass="ring-offset-[var(--md-sys-color-surface)]"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--md-sys-color-outline-variant)]/60 pt-5 text-xs text-[var(--md-sys-color-on-surface-variant)]">
          <p>{dictionary.footer.techStackNote}</p>
          <p className="font-mono text-[var(--md-sys-color-primary)]">
            {sourceColor}
          </p>
        </div>
      </div>
    </footer>
  );
}
