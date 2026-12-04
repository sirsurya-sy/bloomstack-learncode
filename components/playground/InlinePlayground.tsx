"use client";

import { useCallback, useState } from "react";

import {
  M3Button,
  M3Card,
  M3Icon,
  M3LinearProgress,
  M3Snackbar,
  M3Tabs,
} from "@/components/m3";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import type { Locale } from "@/lib/i18n/locales";
import { localePath } from "@/lib/i18n/routing";

import { LazyMonacoEditor } from "./LazyMonacoEditor";
import { SaveSnippetAction } from "./SaveSnippetAction";
import {
  SandboxPreviewFrame,
  type ConsoleEntry,
  type SandboxRunRequest,
  type SandboxRunStatus,
} from "./SandboxPreviewFrame";

export function InlinePlayground({
  locale,
  dictionary,
  title,
  slug,
  lessonId,
  initialHtml = "",
  initialCss = "",
  initialJs = "",
}: {
  locale: Locale;
  dictionary: Dictionary;
  title?: string;
  slug?: string;
  lessonId?: string;
  initialHtml?: string;
  initialCss?: string;
  initialJs?: string;
}) {
  const [html, setHtml] = useState(initialHtml);
  const [css, setCss] = useState(initialCss);
  const [js, setJs] = useState(initialJs);
  const [editing, setEditing] = useState(false);
  const [activeTab, setActiveTab] = useState(0);
  const [run, setRun] = useState<SandboxRunRequest | null>(null);
  const [status, setStatus] = useState<SandboxRunStatus>("idle");
  const [logs, setLogs] = useState<ConsoleEntry[]>([]);
  const [copied, setCopied] = useState(false);

  const handleLog = useCallback((entry: ConsoleEntry) => {
    setLogs((prev) => [...prev.slice(-49), entry]);
  }, []);

  function runCode() {
    setLogs([]);
    setStatus("running");
    setRun({
      runId: crypto.randomUUID(),
      html,
      css,
      js,
    });
  }

  function resetCode() {
    setHtml(initialHtml);
    setCss(initialCss);
    setJs(initialJs);
    setLogs([]);
    setRun(null);
    setStatus("idle");
  }

  async function copyCode() {
    const combined = [
      html ? `<!-- HTML -->\n${html}` : "",
      css ? `/* CSS */\n${css}` : "",
      js ? `// JavaScript\n${js}` : "",
    ]
      .filter(Boolean)
      .join("\n\n");
    try {
      await navigator.clipboard.writeText(combined);
      setCopied(true);
    } catch {
      // Ignore clipboard failures in restricted environments.
    }
  }

  const workspaceHref = slug
    ? `${localePath(locale, "/playground")}?lesson=${encodeURIComponent(slug)}`
    : localePath(locale, "/playground");

  const editorTabs = [
    { id: "html", label: "HTML" },
    { id: "css", label: "CSS" },
    { id: "js", label: "JavaScript" },
  ];

  const previewCode = [
    html ? `<!-- HTML -->\n${html}` : "",
    css ? `/* CSS */\n${css}` : "",
    js ? `// JavaScript\n${js}` : "",
  ]
    .filter(Boolean)
    .join("\n\n");

  return (
    <M3Card variant="outlined" className="my-5 space-y-4 p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <M3Icon name="terminal" className="text-[var(--md-sys-color-primary)]" />
          <h3 className="md-typescale-title-medium font-semibold">
            {title || dictionary.lesson.inlinePlaygroundTitle}
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <M3Button variant="filled" leadingIcon="play_arrow" onClick={runCode}>
            {dictionary.playground.runButton}
          </M3Button>
          <M3Button variant="outlined" leadingIcon="refresh" onClick={resetCode}>
            {dictionary.playground.resetButton}
          </M3Button>
          <M3Button
            variant="tonal"
            leadingIcon="content_copy"
            onClick={() => void copyCode()}
          >
            {dictionary.playground.copyButton}
          </M3Button>
          <M3Button
            variant="text"
            leadingIcon={editing ? "visibility_off" : "edit"}
            onClick={() => setEditing((prev) => !prev)}
          >
            {editing
              ? dictionary.playground.hideEditorButton
              : dictionary.playground.editButton}
          </M3Button>
          <SaveSnippetAction
            locale={locale}
            lessonId={lessonId ?? null}
            defaultTitle={title || slug || dictionary.lesson.inlinePlaygroundTitle}
            html={html}
            css={css}
            js={js}
            loginNextHref={
              slug
                ? `${localePath(locale, "/playground")}?lesson=${encodeURIComponent(slug)}`
                : localePath(locale, "/playground")
            }
            labels={dictionary.snippets}
            signInCta={dictionary.auth.signInLink}
            dismissLabel={dictionary.common.dismiss}
          />
          <M3Button
            variant="text"
            href={workspaceHref}
            leadingIcon="open_in_new"
          >
            {dictionary.lesson.openInPlayground}
          </M3Button>
        </div>
      </div>

      {editing ? (
        <div className="space-y-3">
          <M3Tabs
            tabs={editorTabs}
            activeIndex={activeTab}
            onTabChange={setActiveTab}
            ariaLabel={dictionary.playground.title}
          />
          {activeTab === 0 ? (
            <LazyMonacoEditor
              language="html"
              value={html}
              onChange={setHtml}
              height="200px"
              ariaLabel="HTML editor"
            />
          ) : activeTab === 1 ? (
            <LazyMonacoEditor
              language="css"
              value={css}
              onChange={setCss}
              height="200px"
              ariaLabel="CSS editor"
            />
          ) : (
            <LazyMonacoEditor
              language="javascript"
              value={js}
              onChange={setJs}
              height="200px"
              ariaLabel="JavaScript editor"
            />
          )}
        </div>
      ) : (
        <pre className="overflow-x-auto rounded-xl bg-[var(--md-sys-color-surface-container-low)] p-4 text-sm leading-relaxed text-[var(--md-sys-color-on-surface)]">
          <code>{previewCode}</code>
        </pre>
      )}

      {status === "running" ? (
        <M3LinearProgress
          indeterminate
          ariaLabel={dictionary.playground.statusRunning}
        />
      ) : null}

      {run ? (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <SandboxPreviewFrame
            run={run}
            previewTitle={dictionary.playground.previewTitle}
            timeoutMessage={dictionary.playground.statusTimeout}
            heightClass="h-48"
            onLog={handleLog}
            onStatus={setStatus}
          />
          <div className="flex h-48 flex-col overflow-hidden rounded-xl border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container-lowest)]">
            <div className="flex items-center justify-between border-b border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container)] px-3 py-1.5 text-xs font-medium">
              <span>{dictionary.playground.consoleTitle}</span>
              <span className="text-[var(--md-sys-color-on-surface-variant)]">
                {status === "timeout"
                  ? dictionary.playground.statusTimeout
                  : status === "error"
                    ? dictionary.playground.statusError
                    : status === "ready"
                      ? dictionary.playground.statusReady
                      : dictionary.playground.statusRunning}
              </span>
            </div>
            <div
              data-lenis-prevent
              className="flex-1 space-y-1 overflow-y-auto p-3 font-mono text-xs"
            >
              {logs.length === 0 ? (
                <p className="text-[var(--md-sys-color-on-surface-variant)]">
                  {dictionary.playground.consoleEmpty}
                </p>
              ) : (
                logs.map((entry) => (
                  <p
                    key={entry.id}
                    className={
                      entry.level === "error"
                        ? "text-[var(--md-sys-color-error)]"
                        : "text-[var(--md-sys-color-on-surface)]"
                    }
                  >
                    [{entry.level}] {entry.text}
                  </p>
                ))
              )}
            </div>
          </div>
        </div>
      ) : null}

      <M3Snackbar
        open={copied}
        message={dictionary.lesson.copiedFeedback}
        onClose={() => setCopied(false)}
      />
    </M3Card>
  );
}
