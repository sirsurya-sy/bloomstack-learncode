"use client";

import { motion, useReducedMotion } from "framer-motion";
import { useCallback, useEffect, useState } from "react";

import {
  M3Button,
  M3Card,
  M3Icon,
  M3IconButton,
  M3LinearProgress,
  M3Select,
  M3Snackbar,
  M3Tabs,
} from "@/components/m3";
import { ScrollReveal } from "@/components/transitions/ScrollReveal";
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

export interface PlaygroundPreset {
  id: string;
  label: string;
  lessonId?: string | null;
  snippetId?: string;
  html: string;
  css: string;
  js: string;
}

export function StandalonePlayground({
  locale,
  dictionary,
  presets,
  initialPresetId,
}: {
  locale: Locale;
  dictionary: Dictionary;
  presets: readonly PlaygroundPreset[];
  initialPresetId?: string;
}) {
  const [presetList, setPresetList] = useState<PlaygroundPreset[]>(() => [
    ...presets,
  ]);
  const initialPreset =
    presets.find((p) => p.id === initialPresetId) ?? presets[0];

  const [presetId, setPresetId] = useState(initialPreset?.id ?? "blank");
  const [html, setHtml] = useState(initialPreset?.html ?? "");
  const [css, setCss] = useState(initialPreset?.css ?? "");
  const [js, setJs] = useState(initialPreset?.js ?? "");
  const [activeTab, setActiveTab] = useState(0);
  const [fullscreen, setFullscreen] = useState(false);
  const [run, setRun] = useState<SandboxRunRequest | null>(null);
  const [status, setStatus] = useState<SandboxRunStatus>("idle");
  const [logs, setLogs] = useState<ConsoleEntry[]>([]);
  const [copied, setCopied] = useState(false);
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    if (!fullscreen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setFullscreen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [fullscreen]);

  const handleLog = useCallback((entry: ConsoleEntry) => {
    setLogs((prev) => [...prev.slice(-99), entry]);
  }, []);

  function applyPreset(nextId: string) {
    const found = presetList.find((p) => p.id === nextId);
    setPresetId(nextId);
    setHtml(found?.html ?? "");
    setCss(found?.css ?? "");
    setJs(found?.js ?? "");
    setLogs([]);
    setRun(null);
    setStatus("idle");
  }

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
    applyPreset(presetId);
  }

  async function copyAll() {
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

  const tabs = [
    { id: "html", label: "HTML" },
    { id: "css", label: "CSS" },
    { id: "js", label: "JavaScript" },
  ];

  return (
    <div
      data-lenis-prevent={fullscreen ? "" : undefined}
      className={
        fullscreen
          ? "fixed inset-0 z-50 flex flex-col gap-4 overflow-y-auto bg-[var(--md-sys-color-background)] p-4 sm:p-6"
          : "mx-auto flex w-full max-w-6xl flex-col gap-5"
      }
    >
      <ScrollReveal delay={fullscreen ? 0 : 100}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="md-typescale-headline-small">
              {dictionary.playground.title}
            </h1>
            <p className="md-typescale-body-medium text-[var(--md-sys-color-on-surface-variant)]">
              {dictionary.playground.sandboxNotice}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <M3Select
              label={dictionary.playground.presetLabel}
              value={presetId}
              options={presetList.map((p) => ({ value: p.id, label: p.label }))}
              onValueChange={applyPreset}
            />
            <M3Button variant="filled" leadingIcon="play_arrow" onClick={runCode}>
              {dictionary.playground.runButton}
            </M3Button>
            <M3Button variant="outlined" leadingIcon="refresh" onClick={resetCode}>
              {dictionary.playground.resetButton}
            </M3Button>
            <M3Button
              variant="tonal"
              leadingIcon="content_copy"
              onClick={() => void copyAll()}
            >
              {dictionary.playground.copyButton}
            </M3Button>
            <SaveSnippetAction
              locale={locale}
              lessonId={
                presetList.find((p) => p.id === presetId)?.lessonId ?? null
              }
              snippetId={presetList.find((p) => p.id === presetId)?.snippetId}
              defaultTitle={
                presetList
                  .find((p) => p.id === presetId)
                  ?.label.replace(
                    `${dictionary.snippets.savedPresetsHeading}: `,
                    "",
                  ) ?? dictionary.playground.blankPreset
              }
              html={html}
              css={css}
              js={js}
              loginNextHref={localePath(locale, "/playground")}
              labels={dictionary.snippets}
              signInCta={dictionary.auth.signInLink}
              dismissLabel={dictionary.common.dismiss}
              onSaved={(saved) => {
                const nextPreset: PlaygroundPreset = {
                  id: `snippet:${saved.id}`,
                  label: `${dictionary.snippets.savedPresetsHeading}: ${saved.title}`,
                  lessonId: saved.lessonId,
                  snippetId: saved.id,
                  html: saved.html,
                  css: saved.css,
                  js: saved.js,
                };
                setPresetList((prev) => {
                  const idx = prev.findIndex((p) => p.id === nextPreset.id);
                  if (idx >= 0) {
                    const copy = [...prev];
                    copy[idx] = nextPreset;
                    return copy;
                  }
                  return [...prev, nextPreset];
                });
                setPresetId(nextPreset.id);
              }}
            />
            <M3IconButton
              icon={fullscreen ? "fullscreen_exit" : "fullscreen"}
              ariaLabel={
                fullscreen
                  ? dictionary.playground.fullscreenExit
                  : dictionary.playground.fullscreenEnter
              }
              onClick={() => setFullscreen((prev) => !prev)}
            />
            {!fullscreen ? (
              <M3Button
                variant="text"
                href={localePath(locale, "/learn")}
                leadingIcon="menu_book"
              >
                {dictionary.playground.backToLessons}
              </M3Button>
            ) : null}
          </div>
        </div>
      </ScrollReveal>

      {status === "running" ? (
        <M3LinearProgress
          indeterminate
          ariaLabel={dictionary.playground.statusRunning}
        />
      ) : null}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <ScrollReveal
          delay={fullscreen ? 0 : 180}
          className="flex flex-col lg:col-span-6"
        >
          <M3Card variant="outlined" className="flex-1 space-y-3 p-4">
            <M3Tabs
              tabs={tabs}
              activeIndex={activeTab}
              onTabChange={setActiveTab}
              ariaLabel={dictionary.playground.title}
            />
            {activeTab === 0 ? (
              <LazyMonacoEditor
                language="html"
                value={html}
                onChange={setHtml}
                height={fullscreen ? "62dvh" : "380px"}
                ariaLabel="HTML code"
              />
            ) : activeTab === 1 ? (
              <LazyMonacoEditor
                language="css"
                value={css}
                onChange={setCss}
                height={fullscreen ? "62dvh" : "380px"}
                ariaLabel="CSS code"
              />
            ) : (
              <LazyMonacoEditor
                language="javascript"
                value={js}
                onChange={setJs}
                height={fullscreen ? "62dvh" : "380px"}
                ariaLabel="JavaScript code"
              />
            )}
          </M3Card>
        </ScrollReveal>

        <ScrollReveal
          delay={fullscreen ? 0 : 260}
          className="flex flex-col gap-4 lg:col-span-6"
        >
          <M3Card variant="outlined" className="space-y-2 p-4">
            <div className="flex items-center justify-between text-xs font-medium text-[var(--md-sys-color-on-surface-variant)]">
              <span className="inline-flex items-center gap-1.5">
                <M3Icon name="preview" className="text-base" />
                {dictionary.playground.previewTitle}
              </span>
              <span>
                {status === "timeout"
                  ? dictionary.playground.statusTimeout
                  : status === "error"
                    ? dictionary.playground.statusError
                    : status === "ready"
                      ? dictionary.playground.statusReady
                      : status === "running"
                        ? dictionary.playground.statusRunning
                        : ""}
              </span>
            </div>
            <SandboxPreviewFrame
              run={run}
              previewTitle={dictionary.playground.previewTitle}
              timeoutMessage={dictionary.playground.statusTimeout}
              heightClass={fullscreen ? "h-[38dvh]" : "h-60"}
              onLog={handleLog}
              onStatus={setStatus}
            />
          </M3Card>

          <M3Card variant="outlined" className="flex flex-1 flex-col overflow-hidden p-4">
            <div className="mb-2 flex items-center justify-between">
              <span className="md-typescale-title-small font-semibold">
                {dictionary.playground.consoleTitle}
              </span>
              <M3Button
                variant="text"
                onClick={() => setLogs([])}
              >
                {dictionary.playground.clearConsole}
              </M3Button>
            </div>
            <div
              data-lenis-prevent
              className="h-36 overflow-y-auto rounded-xl bg-[var(--md-sys-color-surface-container-low)] p-3 font-mono text-xs"
            >
              {logs.length === 0 ? (
                <p className="text-[var(--md-sys-color-on-surface-variant)]">
                  {dictionary.playground.consoleEmpty}
                </p>
              ) : (
                logs.map((entry) => (
                  <motion.p
                    key={entry.id}
                    initial={
                      prefersReducedMotion ? false : { opacity: 0, x: -12 }
                    }
                    animate={{ opacity: 1, x: 0 }}
                    transition={{
                      duration: prefersReducedMotion ? 0 : 0.15,
                      ease: [0.23, 1, 0.32, 1],
                    }}
                    className={
                      entry.level === "error"
                        ? "text-[var(--md-sys-color-error)]"
                        : "text-[var(--md-sys-color-on-surface)]"
                    }
                  >
                    [{entry.level}] {entry.text}
                  </motion.p>
                ))
              )}
            </div>
          </M3Card>
        </ScrollReveal>
      </div>

      <M3Snackbar
        open={copied}
        message={dictionary.lesson.copiedFeedback}
        onClose={() => setCopied(false)}
      />
    </div>
  );
}
