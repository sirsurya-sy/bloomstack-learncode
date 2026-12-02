"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import {
  M3Button,
  M3ChipSet,
  M3FilterChip,
  M3TextField,
} from "@/components/m3";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import type { Locale } from "@/lib/i18n/locales";
import { localePath } from "@/lib/i18n/routing";
import type { TechnologyRecord } from "@/lib/validation/content";

export function SearchClient({
  locale,
  dictionary,
  technologies,
  initialQuery,
  initialTech,
}: {
  locale: Locale;
  dictionary: Dictionary;
  technologies: readonly TechnologyRecord[];
  initialQuery: string;
  initialTech: string;
}) {
  const router = useRouter();
  const [query, setQuery] = useState(initialQuery);

  function navigate(nextQuery: string, nextTech: string) {
    const params = new URLSearchParams();
    if (nextQuery.trim()) params.set("q", nextQuery.trim());
    if (nextTech) params.set("tech", nextTech);
    const qs = params.toString();
    const base = localePath(locale, "/search");
    router.push(qs ? `${base}?${qs}` : base);
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    navigate(query, initialTech);
  }

  return (
    <div className="space-y-4">
      <form
        onSubmit={handleSubmit}
        className="flex flex-col gap-3 sm:flex-row sm:items-center"
      >
        <M3TextField
          label={dictionary.search.inputLabel}
          type="search"
          value={query}
          onValueChange={setQuery}
          placeholder={dictionary.search.inputPlaceholder}
          leadingIcon="search"
          className="w-full sm:flex-1 sm:max-w-lg"
        />
        <M3Button
          type="submit"
          variant="filled"
          leadingIcon="search"
          className="self-start sm:self-auto"
        >
          {dictionary.search.submitButton}
        </M3Button>
      </form>

      <M3ChipSet ariaLabel={dictionary.catalog.title}>
        <M3FilterChip
          label={dictionary.search.filterAll}
          selected={!initialTech}
          onSelectedChange={() => navigate(query, "")}
        />
        {technologies.map((tech) => (
          <M3FilterChip
            key={tech.id}
            label={tech.name}
            selected={initialTech === tech.slug}
            onSelectedChange={(sel) => navigate(query, sel ? tech.slug : "")}
          />
        ))}
      </M3ChipSet>
    </div>
  );
}
