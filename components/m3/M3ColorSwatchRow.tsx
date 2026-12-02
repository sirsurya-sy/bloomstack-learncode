"use client";

import type { Locale } from "@/lib/i18n/locales";
import { M3_THEME_PRESETS } from "@/lib/m3/presets";

import { M3Icon } from "./M3Icon";

interface M3ColorSwatchRowProps {
  locale: Locale;
  sourceColor: string;
  customColorLabel: string;
  onSelectColor: (hex: string) => void;
  ringOffsetClass?: string;
}

/**
 * Shared accessible Material You color seed swatches + native custom color picker.
 */
export function M3ColorSwatchRow({
  locale,
  sourceColor,
  customColorLabel,
  onSelectColor,
  ringOffsetClass = "ring-offset-[var(--md-sys-color-surface-container-high)]",
}: M3ColorSwatchRowProps) {
  const swatchSize = "h-7 w-7";
  const iconSize = "text-[14px]";

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {M3_THEME_PRESETS.map((preset) => {
        const selected = sourceColor === preset.hex;
        const presetLabel = locale === "id" ? preset.labelId : preset.labelEn;
        return (
          <button
            key={preset.id}
            type="button"
            aria-label={presetLabel}
            title={presetLabel}
            aria-pressed={selected}
            onClick={() => onSelectColor(preset.hex)}
            style={{ backgroundColor: preset.hex }}
            className={`inline-flex ${swatchSize} items-center justify-center rounded-full border border-[var(--md-sys-color-outline)]/35 transition-transform duration-150 ease-out active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--md-sys-color-primary)] ${
              selected
                ? `ring-2 ring-[var(--md-sys-color-on-surface)] ring-offset-2 ${ringOffsetClass}`
                : "hover:scale-110"
            }`}
          >
            {selected ? (
              <M3Icon
                name="check"
                className={`${iconSize} text-white drop-shadow`}
              />
            ) : null}
          </button>
        );
      })}

      <label
        title={customColorLabel}
        className={`relative inline-flex ${swatchSize} cursor-pointer items-center justify-center rounded-full border border-[var(--md-sys-color-outline)] bg-[var(--md-sys-color-surface)] text-[var(--md-sys-color-on-surface)] transition-transform duration-150 ease-out hover:scale-110 active:scale-95 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[var(--md-sys-color-primary)]`}
      >
        <M3Icon name="colorize" className={iconSize} />
        <input
          type="color"
          aria-label={customColorLabel}
          value={sourceColor}
          onChange={(event) => onSelectColor(event.target.value)}
          className="sr-only"
        />
      </label>
    </div>
  );
}
