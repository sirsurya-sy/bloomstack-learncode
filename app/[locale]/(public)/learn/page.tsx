import type { Metadata } from "next";
import { notFound } from "next/navigation";

import {
  CatalogFilterClient,
  type CatalogLessonItem,
} from "@/components/learning/CatalogFilterClient";
import { M3Button, M3Card, M3Divider } from "@/components/m3";
import { getContentRepository } from "@/db/repositories";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { isSupportedLocale } from "@/lib/i18n/locales";
import { localePath } from "@/lib/i18n/routing";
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
    path: "/learn",
    title: `${dictionary.catalog.title} — ${dictionary.brand.name}`,
    description: dictionary.catalog.subtitle,
  });
}

export default async function TechnologyCatalogPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) {
    notFound();
  }

  const dictionary = getDictionary(locale);
  const repo = getContentRepository();
  const [technologies, publishedLessons] = await Promise.all([
    repo.listPublishedTechnologies(),
    repo.listPublishedLessons({ locale }),
  ]);

  const catalogItems: CatalogLessonItem[] = publishedLessons.map((item) => ({
    id: item.translation.id,
    slug: item.lesson.slug,
    title: item.translation.title,
    summary: item.translation.summary,
    difficulty: item.lesson.difficulty,
    estimatedMinutes: item.lesson.estimatedMinutes,
    technologySlug: item.technology.slug,
    technologyName: item.technology.name,
    categoryName: locale === "id" ? item.category.nameId : item.category.nameEn,
  }));

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-8">
      <header className="space-y-2">
        <h1 className="md-typescale-headline-medium">
          {dictionary.catalog.title}
        </h1>
        <p className="md-typescale-body-large text-[var(--md-sys-color-on-surface-variant)]">
          {dictionary.catalog.subtitle}
        </p>
      </header>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {technologies.map((tech) => (
          <M3Card key={tech.id} variant="outlined" className="flex flex-col justify-between gap-3 p-5">
            <div className="flex items-center gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={tech.iconAsset}
                alt=""
                width={48}
                height={48}
                className="h-12 w-12 rounded-lg bg-[var(--md-sys-color-surface-container-low)] object-contain p-1"
              />
              <div>
                <h2 className="md-typescale-title-large">{tech.name}</h2>
                <p className="md-typescale-body-small text-[var(--md-sys-color-on-surface-variant)]">
                  {locale === "id" ? tech.descriptionId : tech.descriptionEn}
                </p>
              </div>
            </div>
            <div className="flex justify-end">
              <M3Button
                variant="text"
                href={localePath(locale, `/learn/${tech.slug}`)}
              >
                {dictionary.home.browseLessons}
              </M3Button>
            </div>
          </M3Card>
        ))}
      </div>

      <M3Divider />

      <CatalogFilterClient
        locale={locale}
        dictionary={dictionary}
        lessons={catalogItems}
      />
    </div>
  );
}
