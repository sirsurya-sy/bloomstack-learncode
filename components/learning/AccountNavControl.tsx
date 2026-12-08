"use client";

import Link from "next/link";

import { M3Icon } from "@/components/m3";
import type { Locale } from "@/lib/i18n/locales";
import { localePath } from "@/lib/i18n/routing";
import { hasPermission } from "@/lib/permissions/rbac";

import { useLearnerSession } from "./LearnerSessionProvider";

export function AccountNavControl({
  locale,
  signInLabel,
  dashboardLabel,
  adminPanelLabel = "Admin Panel",
}: {
  locale: Locale;
  signInLabel: string;
  dashboardLabel: string;
  adminPanelLabel?: string;
}) {
  const { user } = useLearnerSession();

  const href = user
    ? localePath(locale, "/dashboard")
    : localePath(locale, "/login");
  const label = user ? dashboardLabel : signInLabel;
  const icon = user ? "fact_check" : "login";
  const canAccessAdmin = Boolean(
    user && hasPermission(user.role, "content:read_drafts"),
  );

  return (
    <div className="flex items-center gap-1.5">
      {canAccessAdmin ? (
        <Link
          href={localePath(locale, "/admin")}
          aria-label={adminPanelLabel}
          data-testid="header-admin-link"
          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--md-sys-color-primary-container)] text-sm font-medium text-[var(--md-sys-color-on-primary-container)] no-underline transition-colors hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--md-sys-color-primary)] sm:w-auto sm:gap-1.5 sm:px-3.5"
        >
          <M3Icon name="admin_panel_settings" className="text-[18px]" />
          <span className="md-typescale-label-large hidden max-w-[8rem] truncate sm:inline">
            {adminPanelLabel}
          </span>
        </Link>
      ) : null}

      <Link
        href={href}
        aria-label={user ? `${dashboardLabel}: ${user.displayName}` : signInLabel}
        data-testid="header-account-link"
        className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-medium no-underline transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--md-sys-color-primary)] sm:w-auto sm:gap-1.5 sm:px-3.5 ${
          user
            ? "bg-[var(--md-sys-color-secondary-container)] text-[var(--md-sys-color-on-secondary-container)] hover:brightness-95"
            : "border border-[var(--md-sys-color-outline)] text-[var(--md-sys-color-primary)] hover:bg-[var(--md-sys-color-primary)]/10"
        }`}
      >
        <M3Icon name={icon} className="text-[18px]" />
        <span className="md-typescale-label-large hidden max-w-[8rem] truncate sm:inline">
          {label}
        </span>
      </Link>
    </div>
  );
}
