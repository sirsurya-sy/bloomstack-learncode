"use client";

import dynamic from "next/dynamic";

import { M3LinearProgress } from "@/components/m3";

export const LazyMonacoEditor = dynamic(() => import("./MonacoCodePanel"), {
  ssr: false,
  loading: () => (
    <div className="space-y-2 rounded-xl border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container-low)] p-4">
      <M3LinearProgress indeterminate ariaLabel="Loading code editor" />
    </div>
  ),
});
