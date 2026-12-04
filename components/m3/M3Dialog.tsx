"use client";

import { useEffect, useRef, useSyncExternalStore, type ReactNode } from "react";
import { createPortal } from "react-dom";

import { M3Button } from "./M3Button";

const emptySubscribe = () => () => {};

export interface M3DialogProps {
  open: boolean;
  headline: string;
  children: ReactNode;
  actions?: ReactNode;
  closeLabel?: string;
  onClose: () => void;
  type?: "alert";
}

export function M3Dialog({
  open,
  headline,
  children,
  actions,
  closeLabel = "Close",
  onClose,
  type,
}: M3DialogProps) {
  const canPortal = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );
  const lastFocusedRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (open) {
      lastFocusedRef.current = document.activeElement as HTMLElement | null;
    } else if (lastFocusedRef.current) {
      lastFocusedRef.current.focus();
      lastFocusedRef.current = null;
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  if (!canPortal || !open) {
    return null;
  }

  return createPortal(
    <div
      role={type === "alert" ? "alertdialog" : "dialog"}
      aria-modal="true"
      aria-label={headline}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div className="m3-popover-enter w-full max-w-md rounded-[28px] border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container-high)] p-6 text-[var(--md-sys-color-on-surface)] shadow-xl">
        <h2 className="md-typescale-headline-small mb-3">{headline}</h2>
        <div className="md-typescale-body-medium mb-6 text-[var(--md-sys-color-on-surface-variant)]">
          {children}
        </div>
        <div className="flex flex-wrap justify-end gap-2">
          {actions ?? (
            <M3Button variant="text" onClick={onClose}>
              {closeLabel}
            </M3Button>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}
