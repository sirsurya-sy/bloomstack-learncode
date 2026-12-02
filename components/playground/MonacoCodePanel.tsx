"use client";

import Editor from "@monaco-editor/react";

import { useM3Theme } from "@/components/m3";

export interface MonacoCodePanelProps {
  language: "html" | "css" | "javascript";
  value: string;
  onChange: (value: string) => void;
  height?: string;
  ariaLabel?: string;
}

export default function MonacoCodePanel({
  language,
  value,
  onChange,
  height = "260px",
  ariaLabel,
}: MonacoCodePanelProps) {
  const { mode } = useM3Theme();
  const isDark =
    mode === "dark" ||
    (mode === "system" &&
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-color-scheme: dark)").matches);

  return (
    <div
      aria-label={ariaLabel}
      className="overflow-hidden rounded-xl border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container-lowest)]"
    >
      <Editor
        height={height}
        language={language}
        value={value}
        theme={isDark ? "vs-dark" : "vs"}
        onChange={(next) => onChange(next ?? "")}
        options={{
          minimap: { enabled: false },
          fontSize: 13,
          lineNumbers: "on",
          scrollBeyondLastLine: false,
          automaticLayout: true,
          tabSize: 2,
          wordWrap: "on",
        }}
      />
    </div>
  );
}
