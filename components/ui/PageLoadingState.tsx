"use client";

import { useParams } from "next/navigation";

import { M3LinearProgress, M3LoadingIndicator } from "@/components/m3";

export type PageLoadingKind =
  | "dashboard"
  | "catalog"
  | "lesson"
  | "paths"
  | "search"
  | "playground"
  | "admin";

const DEFAULT_TITLES: Record<"en" | "id", Record<PageLoadingKind, string>> = {
  en: {
    dashboard: "Loading learning progress...",
    catalog: "Loading curriculum...",
    lesson: "Loading lesson...",
    paths: "Loading learning paths...",
    search: "Loading search...",
    playground: "Preparing code playground...",
    admin: "Loading admin workspace...",
  },
  id: {
    dashboard: "Memuat progres belajar...",
    catalog: "Memuat daftar materi...",
    lesson: "Memuat materi...",
    paths: "Memuat alur belajar...",
    search: "Memuat pencarian...",
    playground: "Menyiapkan playground kode...",
    admin: "Memuat ruang admin...",
  },
};

function SkeletonBlock({ className }: { className: string }) {
  return (
    <div
      aria-hidden="true"
      className={`animate-pulse rounded-xl bg-[var(--md-sys-color-surface-container-highest)] ${className}`}
    />
  );
}

/**
 * Page-tailored M3 Expressive loading skeleton featuring the morphing polygon
 * M3LoadingIndicator and wavy indeterminate M3LinearProgress paired with
 * layout-matched placeholders to prevent Cumulative Layout Shift.
 */
export function PageLoadingState({
  kind,
  title,
}: {
  kind: PageLoadingKind;
  title?: string;
}) {
  const params = useParams<{ locale?: string }>();
  const locale = params?.locale === "id" ? "id" : "en";
  const resolvedTitle = title ?? DEFAULT_TITLES[locale][kind];

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={resolvedTitle}
      data-testid={`page-loading-${kind}`}
      className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-6 sm:px-6"
    >
      {/* Top M3 Expressive status strip */}
      <div className="flex flex-col gap-3 rounded-[24px] border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container-low)] p-4 sm:p-5">
        <div className="flex items-center gap-3.5">
          <M3LoadingIndicator
            variant="uncontained"
            size="sm"
            ariaLabel={resolvedTitle}
          />
          <div className="min-w-0 flex-1 space-y-1">
            <p className="md-typescale-title-small font-medium text-[var(--md-sys-color-on-surface)]">
              {resolvedTitle}
            </p>
            <M3LinearProgress
              indeterminate
              variant="wavy"
              ariaLabel={resolvedTitle}
            />
          </div>
        </div>
      </div>

      {kind === "dashboard" ? (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {Array.from({ length: 5 }).map((_, idx) => (
              <div
                key={idx}
                className="flex flex-col justify-between gap-3 rounded-[20px] border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container)] p-4"
              >
                <SkeletonBlock className="h-3.5 w-24" />
                {idx === 4 ? (
                  <div className="flex items-center gap-3">
                    <SkeletonBlock className="h-14 w-14 rounded-full" />
                    <SkeletonBlock className="h-4 w-12" />
                  </div>
                ) : (
                  <>
                    <SkeletonBlock className="h-7 w-14" />
                    <SkeletonBlock className="h-3 w-20" />
                  </>
                )}
              </div>
            ))}
          </div>

          <div className="rounded-[24px] border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container-low)] p-5">
            <SkeletonBlock className="mb-3 h-5 w-48" />
            <SkeletonBlock className="h-48 w-full rounded-2xl" />
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            {Array.from({ length: 3 }).map((_, idx) => (
              <div
                key={idx}
                className="space-y-3 rounded-[20px] border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container-low)] p-4"
              >
                <div className="flex justify-between">
                  <SkeletonBlock className="h-5 w-20" />
                  <SkeletonBlock className="h-5 w-10" />
                </div>
                <SkeletonBlock className="h-2.5 w-full rounded-full" />
                <SkeletonBlock className="h-3.5 w-28" />
              </div>
            ))}
          </div>
        </>
      ) : null}

      {kind === "catalog" || kind === "paths" ? (
        <>
          <div className="flex flex-wrap gap-2">
            <SkeletonBlock className="h-9 w-24 rounded-full" />
            <SkeletonBlock className="h-9 w-28 rounded-full" />
            <SkeletonBlock className="h-9 w-24 rounded-full" />
            <SkeletonBlock className="h-9 w-32 rounded-full" />
          </div>
          <div
            className={`grid gap-4 ${
              kind === "paths"
                ? "grid-cols-1 lg:grid-cols-2"
                : "grid-cols-1 md:grid-cols-2 lg:grid-cols-3"
            }`}
          >
            {Array.from({ length: kind === "paths" ? 4 : 6 }).map((_, idx) => (
              <div
                key={idx}
                className="flex flex-col gap-3 rounded-[20px] border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container-low)] p-5"
              >
                <SkeletonBlock className="h-4 w-20 rounded-full" />
                <SkeletonBlock className="h-6 w-3/4" />
                <SkeletonBlock className="h-4 w-full" />
                <SkeletonBlock className="h-4 w-5/6" />
              </div>
            ))}
          </div>
        </>
      ) : null}

      {kind === "lesson" ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[240px_minmax(0,1fr)]">
          <div className="hidden space-y-3 rounded-[20px] border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container-low)] p-4 lg:block">
            <SkeletonBlock className="h-5 w-32" />
            {Array.from({ length: 7 }).map((_, idx) => (
              <SkeletonBlock key={idx} className="h-8 w-full" />
            ))}
          </div>
          <div className="space-y-5 rounded-[24px] border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container-low)] p-6">
            <SkeletonBlock className="h-4 w-44 rounded-full" />
            <SkeletonBlock className="h-9 w-4/5" />
            <SkeletonBlock className="h-4 w-full" />
            <SkeletonBlock className="h-4 w-11/12" />
            <SkeletonBlock className="h-40 w-full rounded-2xl" />
            <SkeletonBlock className="h-4 w-full" />
            <SkeletonBlock className="h-4 w-5/6" />
          </div>
        </div>
      ) : null}

      {kind === "search" ? (
        <div className="space-y-4">
          <SkeletonBlock className="h-14 w-full rounded-2xl" />
          {Array.from({ length: 4 }).map((_, idx) => (
            <div
              key={idx}
              className="space-y-2 rounded-[20px] border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container-low)] p-4"
            >
              <SkeletonBlock className="h-4 w-24 rounded-full" />
              <SkeletonBlock className="h-5 w-2/3" />
              <SkeletonBlock className="h-4 w-full" />
            </div>
          ))}
        </div>
      ) : null}

      {kind === "playground" ? (
        <div className="grid gap-4 lg:grid-cols-2">
          <SkeletonBlock className="h-[420px] w-full rounded-[24px]" />
          <div className="flex flex-col gap-4">
            <SkeletonBlock className="h-[260px] w-full rounded-[24px]" />
            <SkeletonBlock className="h-[144px] w-full rounded-[24px]" />
          </div>
        </div>
      ) : null}

      {kind === "admin" ? (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-2">
              <SkeletonBlock className="h-7 w-64" />
              <SkeletonBlock className="h-4 w-96 max-w-full" />
            </div>
            <SkeletonBlock className="h-10 w-36 rounded-full" />
          </div>
          <div className="flex flex-wrap gap-2">
            <SkeletonBlock className="h-8 w-20 rounded-full" />
            <SkeletonBlock className="h-8 w-24 rounded-full" />
            <SkeletonBlock className="h-8 w-28 rounded-full" />
            <SkeletonBlock className="h-8 w-24 rounded-full" />
          </div>
          <div className="space-y-3">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div
                key={idx}
                className="flex flex-col justify-between gap-3 rounded-[20px] border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container-low)] p-5 sm:flex-row sm:items-center"
              >
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex gap-2">
                    <SkeletonBlock className="h-5 w-16 rounded-full" />
                    <SkeletonBlock className="h-5 w-24 rounded-full" />
                  </div>
                  <SkeletonBlock className="h-5 w-2/3" />
                  <SkeletonBlock className="h-4 w-1/2" />
                </div>
                <div className="flex shrink-0 gap-2">
                  <SkeletonBlock className="h-10 w-28 rounded-full" />
                  <SkeletonBlock className="h-10 w-24 rounded-full" />
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
