"use client";

import { useEffect, useMemo, useRef } from "react";

import {
  buildSandboxSrcDoc,
  DEFAULT_SANDBOX_TIMEOUT_MS,
  parseSandboxEvent,
  type SandboxConsoleLevel,
} from "@/lib/playground/protocol";

export interface ConsoleEntry {
  id: string;
  level: SandboxConsoleLevel | "system";
  text: string;
}

export type SandboxRunStatus = "idle" | "running" | "ready" | "error" | "timeout";

export interface SandboxRunRequest {
  runId: string;
  html: string;
  css: string;
  js: string;
}

export function SandboxPreviewFrame({
  run,
  previewTitle,
  timeoutMessage,
  heightClass = "h-56",
  onLog,
  onStatus,
}: {
  run: SandboxRunRequest | null;
  previewTitle: string;
  timeoutMessage: string;
  heightClass?: string;
  onLog: (entry: ConsoleEntry) => void;
  onStatus: (status: SandboxRunStatus) => void;
}) {
  const iframeRef = useRef<HTMLIFrameElement>(null);

  const srcDoc = useMemo(() => {
    if (!run) return "";
    return buildSandboxSrcDoc({
      runId: run.runId,
      html: run.html,
      css: run.css,
      js: run.js,
    });
  }, [run]);

  useEffect(() => {
    if (!run) return;

    let completed = false;
    const timeoutId = window.setTimeout(() => {
      if (!completed) {
        completed = true;
        onStatus("timeout");
        onLog({
          id: `${run.runId}-timeout`,
          level: "error",
          text: timeoutMessage,
        });
      }
    }, DEFAULT_SANDBOX_TIMEOUT_MS);

    const handleMessage = (event: MessageEvent) => {
      const parsed = parseSandboxEvent(event, {
        expectedSource: iframeRef.current?.contentWindow ?? null,
        expectedRunId: run.runId,
      });
      if (!parsed) return;

      if (parsed.type === "console") {
        onLog({
          id: `${run.runId}-${crypto.randomUUID()}`,
          level: parsed.level,
          text: parsed.args.join(" "),
        });
      } else if (parsed.type === "error") {
        completed = true;
        window.clearTimeout(timeoutId);
        onStatus("error");
        const location =
          typeof parsed.line === "number" ? ` (line ${parsed.line})` : "";
        onLog({
          id: `${run.runId}-${crypto.randomUUID()}`,
          level: "error",
          text: `${parsed.message}${location}`,
        });
      } else if (parsed.type === "done") {
        if (!completed) {
          completed = true;
          window.clearTimeout(timeoutId);
          onStatus("ready");
        }
      }
    };

    window.addEventListener("message", handleMessage);
    return () => {
      window.removeEventListener("message", handleMessage);
      window.clearTimeout(timeoutId);
    };
  }, [run, timeoutMessage, onLog, onStatus]);

  if (!run) {
    return (
      <div
        className={`flex ${heightClass} items-center justify-center rounded-xl border border-dashed border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container-lowest)] p-4 text-center text-sm text-[var(--md-sys-color-on-surface-variant)]`}
      >
        {previewTitle}
      </div>
    );
  }

  return (
    <iframe
      key={run.runId}
      ref={iframeRef}
      title={previewTitle}
      sandbox="allow-scripts"
      srcDoc={srcDoc}
      className={`w-full ${heightClass} rounded-xl border border-[var(--md-sys-color-outline-variant)] bg-white`}
    />
  );
}
