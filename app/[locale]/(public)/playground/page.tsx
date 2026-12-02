import type { Metadata } from "next";
import { notFound } from "next/navigation";

import {
  StandalonePlayground,
  type PlaygroundPreset,
} from "@/components/playground/StandalonePlayground";
import { getContentRepository } from "@/db/repositories";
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
  const repo = getContentRepository();

  const publishedLessons = await repo.listPublishedLessons({ locale });
  const lessonDetails = await Promise.all(
    publishedLessons.map((item) =>
      repo.getPublishedLessonBySlug(item.lesson.slug, locale),
    ),
  );

  const presets: PlaygroundPreset[] = [
    {
      id: "blank",
      label: dictionary.playground.blankPreset,
      html: `<main class="card">\n  <h1>BloomStack Playground</h1>\n  <p>Edit HTML, CSS, or JavaScript and press Run.</p>\n</main>`,
      css: `.card {\n  padding: 20px;\n  border-radius: 16px;\n  background: #f2fbf2;\n  color: #191d19;\n}`,
      js: `console.log("Sandbox ready!");`,
    },
  ];

  for (const detail of lessonDetails) {
    if (!detail.lesson || !detail.translation || detail.codeExamples.length === 0) {
      continue;
    }
    const first = detail.codeExamples[0];
    presets.push({
      id: detail.lesson.slug,
      label: `${detail.translation.title} — ${first.title}`,
      html: first.html,
      css: first.css,
      js: first.js,
    });
  }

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
