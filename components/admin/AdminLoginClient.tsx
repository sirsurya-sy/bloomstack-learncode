"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import {
  M3Button,
  M3Card,
  M3Icon,
  M3Select,
  M3TextField,
} from "@/components/m3";
import type { AuthUser } from "@/lib/auth/types";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import type { Locale } from "@/lib/i18n/locales";
import { localePath } from "@/lib/i18n/routing";

export function AdminLoginClient({
  locale,
  dictionary,
  authMode,
  personas,
}: {
  locale: Locale;
  dictionary: Dictionary;
  authMode: "local-dev" | "supabase";
  personas: readonly AuthUser[];
}) {
  const router = useRouter();
  const [selectedRole, setSelectedRole] = useState("admin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const payload =
        authMode === "local-dev"
          ? { mode: "local-dev", role: selectedRole, portal: "admin" }
          : { mode: "supabase", email: email.trim(), password, portal: "admin" };

      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as {
          error?: string;
          code?: string;
        };
        if (data.code === "ADMIN_PERMISSION_REQUIRED") {
          setError(dictionary.admin.loginPermissionDeniedError);
        } else {
          setError(data.error ?? dictionary.admin.actionError);
        }
        setSubmitting(false);
        return;
      }

      router.push(localePath(locale, "/admin"));
      router.refresh();
    } catch {
      setError(dictionary.admin.actionError);
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-dvh items-center justify-center bg-[var(--md-sys-color-background)] p-4 text-[var(--md-sys-color-on-background)]">
      <M3Card variant="outlined" className="w-full max-w-md space-y-5 p-6">
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-[var(--md-sys-color-primary)]">
            <M3Icon name="admin_panel_settings" />
            <span className="md-typescale-label-large font-semibold">
              {dictionary.brand.name} CMS
            </span>
          </div>
          <h1 className="md-typescale-headline-small">
            {dictionary.admin.loginTitle}
          </h1>
          <p className="md-typescale-body-medium text-[var(--md-sys-color-on-surface-variant)]">
            {dictionary.admin.loginSubtitle}
          </p>
        </div>

        {authMode === "local-dev" ? (
          <div className="rounded-xl bg-[var(--md-sys-color-secondary-container)] p-3 text-xs text-[var(--md-sys-color-on-secondary-container)]">
            {dictionary.admin.loginLocalNotice}
          </div>
        ) : null}

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          <button type="submit" hidden tabIndex={-1} aria-hidden="true" />
          {authMode === "local-dev" ? (
            <M3Select
              label={dictionary.admin.loginRoleLabel}
              value={selectedRole}
              options={personas.map((p) => ({
                value: p.role,
                label: `${p.displayName} (${p.role})`,
              }))}
              onValueChange={setSelectedRole}
              className="w-full"
            />
          ) : (
            <>
              <M3TextField
                label={dictionary.admin.loginEmailLabel}
                type="email"
                value={email}
                onValueChange={setEmail}
                required
                className="w-full"
              />
              <M3TextField
                label={dictionary.admin.loginPasswordLabel}
                type="password"
                value={password}
                onValueChange={setPassword}
                required
                showPasswordLabel={dictionary.auth.showPassword}
                hidePasswordLabel={dictionary.auth.hidePassword}
                className="w-full"
              />
            </>
          )}

          {error ? (
            <p
              role="alert"
              className="text-sm font-medium text-[var(--md-sys-color-error)]"
            >
              {error}
            </p>
          ) : null}

          <div className="flex items-center justify-between gap-2 pt-2">
            <M3Button variant="text" href={localePath(locale, "/")}>
              {dictionary.admin.navPublicSite}
            </M3Button>
            <M3Button
              type="submit"
              variant="filled"
              disabled={submitting}
              leadingIcon="login"
            >
              {dictionary.admin.loginSubmit}
            </M3Button>
          </div>
        </form>
      </M3Card>
    </div>
  );
}
