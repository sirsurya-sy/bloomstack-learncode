"use client";

import Link from "next/link";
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

import { useLearnerSession } from "./LearnerSessionProvider";

export function LearnerAuthClient({
  mode,
  locale,
  dictionary,
  authMode,
  personas,
  nextPath,
}: {
  mode: "login" | "register";
  locale: Locale;
  dictionary: Dictionary;
  authMode: "local-dev" | "supabase";
  personas: readonly AuthUser[];
  nextPath: string;
}) {
  const router = useRouter();
  const { refreshSession } = useLearnerSession();

  const [selectedRole, setSelectedRole] = useState("user");
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [confirmationSent, setConfirmationSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const isRegister = mode === "register";
  const alternateHref = `${localePath(locale, isRegister ? "/login" : "/register")}?next=${encodeURIComponent(nextPath)}`;

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setConfirmationSent(false);

    if (isRegister) {
      if (displayName.trim().length < 2 || !email.includes("@")) {
        setError(dictionary.auth.genericError);
        return;
      }
      if (authMode === "supabase" && password.length < 8) {
        setError(dictionary.auth.passwordHint);
        return;
      }
    } else if (authMode === "supabase") {
      if (!email.includes("@") || password.length < 8) {
        setError(dictionary.auth.genericError);
        return;
      }
    }

    setSubmitting(true);

    try {
      const endpoint = isRegister ? "/api/auth/register" : "/api/auth/login";
      const payload = isRegister
        ? authMode === "local-dev"
          ? {
              mode: "local-dev",
              displayName: displayName.trim(),
              email: email.trim(),
            }
          : {
              mode: "supabase",
              displayName: displayName.trim(),
              email: email.trim(),
              password,
            }
        : authMode === "local-dev"
          ? { mode: "local-dev", role: selectedRole, portal: "public" }
          : {
              mode: "supabase",
              email: email.trim(),
              password,
              portal: "public",
            };

      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
        code?: string;
        requiresEmailConfirmation?: boolean;
      };

      if (!response.ok) {
        if (data.code === "ADMIN_PORTAL_REQUIRED") {
          setError(dictionary.auth.adminPortalRequiredError);
        } else {
          setError(data.error ?? dictionary.auth.genericError);
        }
        setSubmitting(false);
        return;
      }

      if (isRegister && data.requiresEmailConfirmation) {
        setConfirmationSent(true);
        setSubmitting(false);
        return;
      }

      await refreshSession();
      router.push(nextPath);
      router.refresh();
    } catch {
      setError(dictionary.auth.genericError);
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto my-auto flex w-full max-w-md flex-col justify-center py-6">
      <M3Card variant="outlined" className="w-full space-y-5 p-6">
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-[var(--md-sys-color-primary)]">
            <M3Icon name={isRegister ? "eco" : "login"} />
            <span className="md-typescale-label-large font-semibold">
              {dictionary.brand.name}
            </span>
          </div>
          <h1 className="md-typescale-headline-small text-[var(--md-sys-color-on-surface)]">
            {isRegister
              ? dictionary.auth.registerTitle
              : dictionary.auth.loginTitle}
          </h1>
          <p className="md-typescale-body-medium text-[var(--md-sys-color-on-surface-variant)]">
            {isRegister
              ? dictionary.auth.registerSubtitle
              : dictionary.auth.loginSubtitle}
          </p>
        </div>

        {authMode === "local-dev" ? (
          <div
            role="note"
            className="rounded-xl bg-[var(--md-sys-color-secondary-container)] p-3 text-xs text-[var(--md-sys-color-on-secondary-container)]"
          >
            {isRegister
              ? dictionary.auth.localDevRegisterNotice
              : dictionary.auth.localDevNotice}
          </div>
        ) : null}

        {confirmationSent ? (
          <div
            role="status"
            className="space-y-2 rounded-xl border border-[var(--md-sys-color-primary)]/30 bg-[var(--md-sys-color-primary-container)]/50 p-4 text-[var(--md-sys-color-on-surface)]"
          >
            <div className="flex items-center gap-2 font-semibold text-[var(--md-sys-color-primary)]">
              <M3Icon name="info" />
              <span className="md-typescale-title-small">
                {dictionary.auth.emailConfirmationTitle}
              </span>
            </div>
            <p className="md-typescale-body-small text-[var(--md-sys-color-on-surface-variant)]">
              {dictionary.auth.emailConfirmationBody}
            </p>
            <div className="pt-1">
              <M3Button
                variant="filled"
                href={`${localePath(locale, "/login")}?next=${encodeURIComponent(nextPath)}`}
                leadingIcon="login"
              >
                {dictionary.auth.switchToLoginLink}
              </M3Button>
            </div>
          </div>
        ) : (
          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
            <button type="submit" hidden tabIndex={-1} aria-hidden="true" />

            {isRegister ? (
              <>
                <M3TextField
                  label={dictionary.auth.displayNameLabel}
                  placeholder={dictionary.auth.displayNamePlaceholder}
                  value={displayName}
                  onValueChange={setDisplayName}
                  required
                  name="displayName"
                  className="w-full"
                />
                <M3TextField
                  label={dictionary.auth.emailLabel}
                  placeholder={dictionary.auth.emailPlaceholder}
                  type="email"
                  value={email}
                  onValueChange={setEmail}
                  required
                  name="email"
                  className="w-full"
                />
                {authMode === "supabase" ? (
                  <M3TextField
                    label={dictionary.auth.passwordLabel}
                    placeholder={dictionary.auth.passwordPlaceholder}
                    supportingText={dictionary.auth.passwordHint}
                    type="password"
                    value={password}
                    onValueChange={setPassword}
                    required
                    name="password"
                    showPasswordLabel={dictionary.auth.showPassword}
                    hidePasswordLabel={dictionary.auth.hidePassword}
                    className="w-full"
                  />
                ) : null}
              </>
            ) : authMode === "local-dev" ? (
              <M3Select
                label={dictionary.auth.localDevRoleLabel}
                value={selectedRole}
                options={personas.map((persona) => ({
                  value: persona.role,
                  label:
                    persona.role === "user"
                      ? dictionary.auth.localDevLearnerOption
                      : `${persona.displayName} (${persona.role})`,
                }))}
                onValueChange={setSelectedRole}
                className="w-full"
              />
            ) : (
              <>
                <M3TextField
                  label={dictionary.auth.emailLabel}
                  placeholder={dictionary.auth.emailPlaceholder}
                  type="email"
                  value={email}
                  onValueChange={setEmail}
                  required
                  name="email"
                  className="w-full"
                />
                <M3TextField
                  label={dictionary.auth.passwordLabel}
                  placeholder={dictionary.auth.passwordPlaceholder}
                  type="password"
                  value={password}
                  onValueChange={setPassword}
                  required
                  name="password"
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

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
              <M3Button variant="text" href={localePath(locale, "/learn")}>
                {dictionary.auth.backToLessons}
              </M3Button>
              <M3Button
                type="submit"
                variant="filled"
                disabled={submitting}
                leadingIcon={isRegister ? "check_circle" : "login"}
              >
                {isRegister
                  ? dictionary.auth.registerSubmit
                  : dictionary.auth.loginSubmit}
              </M3Button>
            </div>
          </form>
        )}

        <div className="border-t border-[var(--md-sys-color-outline-variant)] pt-4 text-center text-sm text-[var(--md-sys-color-on-surface-variant)]">
          <span>
            {isRegister
              ? dictionary.auth.switchToLoginPrompt
              : dictionary.auth.switchToRegisterPrompt}{" "}
          </span>
          <Link
            href={alternateHref}
            className="font-semibold text-[var(--md-sys-color-primary)] underline underline-offset-4"
          >
            {isRegister
              ? dictionary.auth.switchToLoginLink
              : dictionary.auth.switchToRegisterLink}
          </Link>
        </div>
      </M3Card>
    </div>
  );
}
