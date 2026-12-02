"use client";

import { useEffect, useRef, type ReactNode } from "react";

import { M3Button } from "./M3Button";
import { useMaterialWebElement } from "./register";

const loadDialog = () => import("@material/web/dialog/dialog.js");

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
  const defined = useMaterialWebElement("md-dialog", loadDialog);
  const dialogRef = useRef<HTMLElement & { open: boolean }>(null);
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
    const el = dialogRef.current;
    if (!el || !defined) return;

    const handleClosed = () => {
      onClose();
    };

    el.addEventListener("closed", handleClosed);
    return () => el.removeEventListener("closed", handleClosed);
  }, [defined, onClose]);

  if (!defined) {
    if (!open) return null;
    return (
      <div
        role={type === "alert" ? "alertdialog" : "dialog"}
        aria-modal="true"
        aria-label={headline}
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      >
        <div className="w-full max-w-md rounded-[28px] bg-[var(--md-sys-color-surface-container-high)] p-6 text-[var(--md-sys-color-on-surface)] shadow-xl">
          <h2 className="md-typescale-headline-small mb-3">{headline}</h2>
          <div className="md-typescale-body-medium mb-6 text-[var(--md-sys-color-on-surface-variant)]">
            {children}
          </div>
          <div className="flex justify-end gap-2">
            {actions ?? (
              <M3Button variant="text" onClick={onClose}>
                {closeLabel}
              </M3Button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <md-dialog ref={dialogRef} open={open || undefined} type={type}>
      <div slot="headline">{headline}</div>
      <div slot="content">{children}</div>
      <div slot="actions">
        {actions ?? (
          <M3Button variant="text" onClick={onClose}>
            {closeLabel}
          </M3Button>
        )}
      </div>
    </md-dialog>
  );
}
