"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { M3Button, M3TextField } from "@/components/m3";
import type { Locale } from "@/lib/i18n/locales";
import { localePath } from "@/lib/i18n/routing";

export function HomeSearchBox({
  locale,
  label,
  placeholder,
  submitLabel,
}: {
  locale: Locale;
  label: string;
  placeholder: string;
  submitLabel: string;
}) {
  const [query, setQuery] = useState("");
  const router = useRouter();

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const trimmed = query.trim();
    const base = localePath(locale, "/search");
    router.push(trimmed ? `${base}?q=${encodeURIComponent(trimmed)}` : base);
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-col gap-3 sm:flex-row sm:items-center"
    >
      <M3TextField
        label={label}
        type="search"
        value={query}
        onValueChange={setQuery}
        placeholder={placeholder}
        leadingIcon="search"
        className="w-full sm:flex-1 sm:max-w-md"
      />
      <M3Button
        type="submit"
        variant="filled"
        leadingIcon="search"
        className="self-start sm:self-auto"
      >
        {submitLabel}
      </M3Button>
    </form>
  );
}
