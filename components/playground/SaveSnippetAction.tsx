"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import {
  M3Button,
  M3Dialog,
  M3Snackbar,
  M3TextField,
} from "@/components/m3";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import type { Locale } from "@/lib/i18n/locales";
import { localePath } from "@/lib/i18n/routing";
import type { UserCodeSnippetRecord } from "@/lib/validation/progress";

import { useLearnerSession } from "../learning/LearnerSessionProvider";

export function SaveSnippetAction({
  locale,
  lessonId,
  snippetId,
  defaultTitle,
  html,
  css,
  js,
  loginNextHref,
  labels,
  signInCta,
  dismissLabel,
  onSaved,
}: {
  locale: Locale;
  lessonId?: string | null;
  snippetId?: string;
  defaultTitle: string;
  html: string;
  css: string;
  js: string;
  loginNextHref: string;
  labels: Dictionary["snippets"];
  signInCta: string;
  dismissLabel: string;
  onSaved?: (snippet: UserCodeSnippetRecord) => void;
}) {
  const { user } = useLearnerSession();

  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState(defaultTitle);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [snackbarMessage, setSnackbarMessage] = useState<string | null>(null);

  function openDialog() {
    setTitle(defaultTitle);
    setError(null);
    setOpen(true);
  }

  async function handleSave(event?: FormEvent) {
    event?.preventDefault();
    if (!user || saving) return;

    const trimmedTitle = title.trim();
    if (
      trimmedTitle.length < 2 ||
      (html.trim().length === 0 && css.trim().length === 0 && js.trim().length === 0)
    ) {
      setError(labels.savedError);
      return;
    }

    setError(null);
    setSaving(true);
    try {
      const response = await fetch("/api/snippets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: snippetId,
          lessonId: lessonId ?? null,
          title: trimmedTitle,
          html,
          css,
          js,
        }),
      });

      if (!response.ok) {
        setError(labels.savedError);
        return;
      }

      const data = (await response.json()) as { snippet: UserCodeSnippetRecord };
      setOpen(false);
      setSnackbarMessage(labels.savedSuccessToast);
      onSaved?.(data.snippet);
    } catch {
      setError(labels.savedError);
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <M3Button variant="outlined" leadingIcon="save" onClick={openDialog}>
        {labels.saveButton}
      </M3Button>

      <M3Dialog
        open={open}
        headline={user ? labels.dialogTitle : labels.dialogGuestTitle}
        closeLabel={labels.cancelButton}
        onClose={() => setOpen(false)}
        actions={
          user ? (
            <>
              <M3Button variant="text" onClick={() => setOpen(false)}>
                {labels.cancelButton}
              </M3Button>
              <M3Button
                variant="filled"
                leadingIcon="save"
                disabled={saving}
                onClick={() => void handleSave()}
              >
                {labels.confirmSaveButton}
              </M3Button>
            </>
          ) : (
            <>
              <M3Button variant="text" onClick={() => setOpen(false)}>
                {labels.cancelButton}
              </M3Button>
              <M3Button
                variant="filled"
                leadingIcon="login"
                href={`${localePath(locale, "/login")}?next=${encodeURIComponent(loginNextHref)}`}
              >
                {signInCta}
              </M3Button>
            </>
          )
        }
      >
        {user ? (
          <form onSubmit={(e) => void handleSave(e)} className="space-y-3 pt-1">
            <M3TextField
              label={labels.titleLabel}
              placeholder={labels.titlePlaceholder}
              value={title}
              onValueChange={setTitle}
              name="snippetTitle"
              required
              error={Boolean(error)}
              errorText={error ?? undefined}
              className="w-full"
            />
          </form>
        ) : (
          <p>{labels.dialogGuestBody}</p>
        )}
      </M3Dialog>

      {snackbarMessage ? (
        <SnippetSavedSnackbar
          message={snackbarMessage}
          actionLabel={labels.openDashboardCta}
          dismissLabel={dismissLabel}
          dashboardHref={`${localePath(locale, "/dashboard")}#saved-snippets`}
          onClose={() => setSnackbarMessage(null)}
        />
      ) : null}
    </>
  );
}

function SnippetSavedSnackbar({
  message,
  actionLabel,
  dismissLabel,
  dashboardHref,
  onClose,
}: {
  message: string;
  actionLabel: string;
  dismissLabel: string;
  dashboardHref: string;
  onClose: () => void;
}) {
  const router = useRouter();
  return (
    <M3Snackbar
      open
      message={message}
      actionLabel={actionLabel}
      closeAriaLabel={dismissLabel}
      onAction={() => router.push(dashboardHref)}
      onClose={onClose}
    />
  );
}
