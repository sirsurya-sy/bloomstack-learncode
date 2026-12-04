"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { M3Button, M3Icon, M3IconButton } from "@/components/m3";

import { useLearnerSession } from "./LearnerSessionProvider";

export interface CurriculumLinkItem {
  lessonId?: string;
  slug: string;
  title: string;
  href: string;
  active: boolean;
}

export function LessonCurriculumSidebar({
  title,
  openLabel,
  closeLabel,
  items,
}: {
  title: string;
  openLabel: string;
  closeLabel: string;
  items: readonly CurriculumLinkItem[];
}) {
  const [sheetOpen, setSheetOpen] = useState(false);
  const { progressByLessonId } = useLearnerSession();

  useEffect(() => {
    if (!sheetOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSheetOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [sheetOpen]);

  const listMarkup = (
    <ul className="space-y-1">
      {items.map((item) => {
        const status = item.lessonId
          ? progressByLessonId[item.lessonId]
          : undefined;
        const isCompleted = status === "completed";
        const isInProgress = status === "in_progress";

        return (
          <li key={item.slug}>
            <Link
              href={item.href}
              aria-current={item.active ? "page" : undefined}
              onClick={() => setSheetOpen(false)}
              className={`flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-sm transition-colors ${
                item.active
                  ? "bg-[var(--md-sys-color-secondary-container)] font-semibold text-[var(--md-sys-color-on-secondary-container)]"
                  : "text-[var(--md-sys-color-on-surface-variant)] hover:bg-[var(--md-sys-color-surface-container-high)]"
              }`}
            >
              <span className="min-w-0 flex-1 break-words">{item.title}</span>
              {isCompleted ? (
                <M3Icon
                  name="check_circle"
                  className="shrink-0 text-[16px] text-[var(--md-sys-color-primary)]"
                />
              ) : isInProgress ? (
                <M3Icon
                  name="history"
                  className="shrink-0 text-[15px] text-[var(--md-sys-color-on-surface-variant)]"
                />
              ) : null}
            </Link>
          </li>
        );
      })}
    </ul>
  );

  return (
    <>
      <div className="xl:hidden">
        <M3Button
          variant="tonal"
          leadingIcon="toc"
          onClick={() => setSheetOpen(true)}
        >
          {openLabel}
        </M3Button>
      </div>

      {sheetOpen ? (
        <div className="fixed inset-0 z-40 flex items-end xl:hidden">
          <div
            className="m3-scrim fixed inset-0 bg-black/40"
            aria-hidden="true"
            onClick={() => setSheetOpen(false)}
          />
          <aside
            aria-label={title}
            className="m3-snackbar relative z-10 max-h-[75dvh] w-full overflow-y-auto rounded-t-[28px] bg-[var(--md-sys-color-surface-container-low)] p-5 text-[var(--md-sys-color-on-surface)] shadow-2xl"
          >
            <div className="mb-3 flex items-center justify-between">
              <h2 className="md-typescale-title-medium font-semibold">
                {title}
              </h2>
              <M3IconButton
                icon="close"
                ariaLabel={closeLabel}
                onClick={() => setSheetOpen(false)}
              />
            </div>
            <nav>{listMarkup}</nav>
          </aside>
        </div>
      ) : null}

      <aside
        aria-label={title}
        className="hidden w-56 shrink-0 rounded-2xl bg-[var(--md-sys-color-surface-container-low)] p-4 xl:block"
      >
        <h2 className="md-typescale-title-small mb-3 font-semibold text-[var(--md-sys-color-on-surface)]">
          {title}
        </h2>
        <nav>{listMarkup}</nav>
      </aside>
    </>
  );
}
