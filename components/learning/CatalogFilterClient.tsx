"use client";

import { useState } from "react";

import {
  M3Button,
  M3Card,
  M3ChipSet,
  M3FilterChip,
  M3Icon,
} from "@/components/m3";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import type { Locale } from "@/lib/i18n/locales";
import { localePath } from "@/lib/i18n/routing";
import type { DifficultyLevel } from "@/lib/validation/content";

export interface CatalogLessonItem {
  id: string;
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

  const levels: readonly DifficultyLevel[] = [
    "beginner",
    "intermediate",
    "advanced",
  ];

  return (
    <div className="space-y-5">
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
          {filtered.map((item) => (
            <M3Card
              key={item.id}
              variant="outlined"
              className="card-hover-lift m3-hover-surface flex h-full flex-col justify-between gap-4 p-5"
            >
              <div className="space-y-2.5">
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
                <h3 className="md-typescale-title-large font-semibold">
                  {item.title}
                </h3>
                <p className="md-typescale-body-medium leading-relaxed text-[var(--md-sys-color-on-surface-variant)]">
                  {item.summary}
                </p>
              </div>

              <div className="flex justify-start pt-1">
                <M3Button
                  variant="tonal"
                  href={localePath(
                    locale,
                    `/learn/${item.technologySlug}/${item.slug}`,
                  )}
                  leadingIcon="menu_book"
                >
                  {dictionary.catalog.readLesson}
                </M3Button>
              </div>
            </M3Card>
          ))}
        </div>
      )}
    </div>
  );
}
