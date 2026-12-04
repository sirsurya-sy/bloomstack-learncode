"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

import {
  M3Card,
  M3ChipSet,
  M3FilterChip,
  M3Icon,
} from "@/components/m3";
import { ScrollReveal } from "@/components/transitions/ScrollReveal";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import type { Locale } from "@/lib/i18n/locales";
import { localePath } from "@/lib/i18n/routing";
import type { DifficultyLevel } from "@/lib/validation/content";

import {
  LearnerTrackProgressBanner,
  LessonStepStatusPill,
} from "./LearnerTrackProgressBar";

export interface CatalogLessonItem {
  id: string;
  lessonId?: string;
  slug: string;
  title: string;
  summary: string;
  difficulty: DifficultyLevel;
  estimatedMinutes: number;
  technologySlug: string;
  technologyName: string;
  categoryName: string;
}

export function CatalogFilterClient({
  locale,
  dictionary,
  lessons,
}: {
  locale: Locale;
  dictionary: Dictionary;
  lessons: readonly CatalogLessonItem[];
}) {
  const [selectedDifficulty, setSelectedDifficulty] = useState<
    DifficultyLevel | "all"
  >("all");

  const filtered =
    selectedDifficulty === "all"
      ? lessons
      : lessons.filter((item) => item.difficulty === selectedDifficulty);

  const trackLessonIds = useMemo(
    () =>
      lessons
        .map((item) => item.lessonId)
        .filter((id): id is string => Boolean(id)),
    [lessons],
  );

  const levels: readonly DifficultyLevel[] = [
    "beginner",
    "intermediate",
    "advanced",
  ];

  return (
    <div className="space-y-5">
      <LearnerTrackProgressBanner
        lessonIds={trackLessonIds}
        ofLabel={dictionary.dashboard.lessonsOfTotal}
        completedLabel={dictionary.dashboard.stepStatusDone}
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <M3ChipSet ariaLabel={dictionary.catalog.filterByDifficulty}>
          <M3FilterChip
            label={dictionary.catalog.allLevels}
            selected={selectedDifficulty === "all"}
            onSelectedChange={() => setSelectedDifficulty("all")}
          />
          {levels.map((level) => (
            <M3FilterChip
              key={level}
              label={dictionary.difficulty[level]}
              selected={selectedDifficulty === level}
              onSelectedChange={(sel) =>
                setSelectedDifficulty(sel ? level : "all")
              }
            />
          ))}
        </M3ChipSet>
        <span className="md-typescale-label-large text-[var(--md-sys-color-on-surface-variant)]">
          {filtered.length} {dictionary.catalog.lessonsAvailable}
        </span>
      </div>

      {filtered.length === 0 ? (
        <M3Card variant="outlined" className="p-6">
          <div className="flex items-start gap-3">
            <M3Icon
              name="search_off"
              className="text-[var(--md-sys-color-on-surface-variant)]"
            />
            <div className="space-y-1">
              <h3 className="md-typescale-title-medium">
                {dictionary.catalog.emptyTitle}
              </h3>
              <p className="md-typescale-body-medium text-[var(--md-sys-color-on-surface-variant)]">
                {dictionary.catalog.emptyDescription}
              </p>
            </div>
          </div>
        </M3Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filtered.map((item, index) => (
            <ScrollReveal
              key={item.id}
              delay={100 + Math.min(index, 8) * 60}
              variant="blur"
              scrollDriven
              staggerIndex={index % 2}
              className="h-full"
            >
              <article className="card-hover-lift flex h-full flex-col justify-between gap-4 rounded-[20px] border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface)] p-5">
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[var(--md-sys-color-on-surface-variant)]">
                      <span className="rounded-full bg-[var(--md-sys-color-secondary-container)] px-3 py-0.5 text-[var(--md-sys-color-on-secondary-container)]">
                        {item.technologyName}
                      </span>
                      <span>{item.categoryName}</span>
                      <span>·</span>
                      <span>{dictionary.difficulty[item.difficulty]}</span>
                      <span>·</span>
                      <span>
                        {item.estimatedMinutes} {dictionary.home.minutesUnit}
                      </span>
                    </div>
                    <LessonStepStatusPill
                      lessonId={item.lessonId}
                      completedLabel={dictionary.dashboard.stepStatusDone}
                      inProgressLabel={dictionary.dashboard.stepStatusActive}
                    />
                  </div>
                  <h3 className="md-typescale-title-large font-semibold">
                    {item.title}
                  </h3>
                  <p className="md-typescale-body-medium leading-relaxed text-[var(--md-sys-color-on-surface-variant)]">
                    {item.summary}
                  </p>
                </div>

                <div className="flex justify-start pt-1">
                  <Link
                    href={localePath(
                      locale,
                      `/learn/${item.technologySlug}/${item.slug}`,
                    )}
                    className="inline-flex h-10 items-center gap-2 rounded-full bg-[var(--md-sys-color-secondary-container)] px-4 text-sm font-medium text-[var(--md-sys-color-on-secondary-container)] no-underline transition-colors hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--md-sys-color-primary)]"
                  >
                    <M3Icon name="menu_book" className="text-[18px]" />
                    <span>{dictionary.catalog.readLesson}</span>
                  </Link>
                </div>
              </article>
            </ScrollReveal>
          ))}
        </div>
      )}
    </div>
  );
}
