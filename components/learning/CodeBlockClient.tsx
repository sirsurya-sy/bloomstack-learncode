"use client";

import { useState } from "react";

import { M3Button, M3Icon, M3Snackbar } from "@/components/m3";

export function CodeBlockClient({
  title,
  language,
  code,
  copyLabel = "Copy code",
  copiedFeedback = "Code copied to clipboard.",
}: {
  title?: string;
  language?: string;
  code: string;
  copyLabel?: string;
  copiedFeedback?: string;
}) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
    } catch {
      // Clipboard API may be blocked in restricted frames.
    }
  }

  return (
    <div className="my-4 overflow-hidden rounded-2xl border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container-low)]">
      <div className="flex items-center justify-between gap-3 border-b border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container)] px-4 py-2">
        <div className="flex min-w-0 flex-1 items-center gap-2 text-xs font-medium text-[var(--md-sys-color-on-surface-variant)]">
          <M3Icon name="code" className="shrink-0 text-base" />
          <span className="truncate">
            {title || (language ? language.toUpperCase() : "CODE")}
          </span>
        </div>
        <M3Button
          variant="text"
          leadingIcon={copied ? "check" : "content_copy"}
          onClick={() => void handleCopy()}
        >
          {copyLabel}
        </M3Button>
      </div>
      <pre className="overflow-x-auto p-4 text-sm leading-relaxed text-[var(--md-sys-color-on-surface)]">
        <code>{code}</code>
      </pre>
      <M3Snackbar
        open={copied}
        message={copiedFeedback}
        onClose={() => setCopied(false)}
      />
    </div>
  );
}
