import type { Metadata } from "next";
import { notFound } from "next/navigation";

import {
  StandalonePlayground,
  type PlaygroundPreset,
} from "@/components/playground/StandalonePlayground";
import { getCachedPlaygroundPresets } from "@/lib/content/published-cache";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { isSupportedLocale } from "@/lib/i18n/locales";
import { buildLocaleMetadata } from "@/lib/seo/metadata";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) return {};
  const dictionary = getDictionary(locale);

  return buildLocaleMetadata({
    locale,
    path: "/playground",
    title: `${dictionary.playground.title} — ${dictionary.brand.name}`,
    description: dictionary.playground.subtitle,
  });
}

export default async function StandalonePlaygroundPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ lesson?: string }>;
}) {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) {
    notFound();
  }

  const sp = await searchParams;
  const requestedSlug = sp.lesson?.trim();
  const dictionary = getDictionary(locale);
  const lessonPresets = await getCachedPlaygroundPresets(locale);

  const presets: PlaygroundPreset[] = [
    {
      id: "blank",
      label: dictionary.playground.blankPreset,
      html: `<main class="card">\n  <h1>BloomStack Playground</h1>\n  <p>Edit HTML, CSS, or JavaScript and press Run.</p>\n</main>`,
      css: `.card {\n  padding: 20px;\n  border-radius: 16px;\n  background: #f2fbf2;\n  color: #191d19;\n}`,
      js: `console.log("Sandbox ready!");`,
    },
    ...lessonPresets,
  ];

  const initialPresetId =
    requestedSlug && presets.some((p) => p.id === requestedSlug)
      ? requestedSlug
      : presets[0].id;

  return (
    <StandalonePlayground
      locale={locale}
      dictionary={dictionary}
      presets={presets}
      initialPresetId={initialPresetId}
    />
  );
}
