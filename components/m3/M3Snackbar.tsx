"use client";

import { useEffect } from "react";

import { M3Button } from "./M3Button";
import { M3IconButton } from "./M3IconButton";

export interface M3SnackbarProps {
  open: boolean;
  message: string;
  actionLabel?: string;
  closeAriaLabel?: string;
  durationMs?: number;
  onAction?: () => void;
  onClose: () => void;
}

export function M3Snackbar({
  open,
  message,
  actionLabel,
  closeAriaLabel = "Dismiss notification",
  durationMs = 5000,
  onAction,
  onClose,
}: M3SnackbarProps) {
  useEffect(() => {
    if (!open || durationMs <= 0) return;
    const timer = window.setTimeout(onClose, durationMs);
    return () => window.clearTimeout(timer);
  }, [open, durationMs, onClose]);

  if (!open) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="m3-snackbar fixed right-4 bottom-20 left-4 z-50 mx-auto flex max-w-md items-center justify-between gap-3 rounded px-4 py-2.5 shadow-lg sm:bottom-6 sm:left-auto"
    >
      <span className="md-typescale-body-medium">{message}</span>
      <div className="flex shrink-0 items-center gap-1">
        {actionLabel && onAction ? (
          <M3Button
            variant="text"
            onClick={onAction}
            className="[--md-text-button-label-text-color:var(--md-sys-color-inverse-primary)]"
          >
            {actionLabel}
          </M3Button>
        ) : null}
        <M3IconButton
          icon="close"
          ariaLabel={closeAriaLabel}
          onClick={onClose}
          className="[--md-icon-button-icon-color:var(--md-sys-color-inverse-on-surface)]"
        />
      </div>
    </div>
  );
}
