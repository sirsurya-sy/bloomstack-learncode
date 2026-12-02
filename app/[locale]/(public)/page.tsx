import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { HomeSearchBox } from "@/components/learning/HomeSearchBox";
import { M3Button, M3Card, M3Divider, M3Icon } from "@/components/m3";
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
    path: "/",
    title: `${dictionary.brand.name} — ${dictionary.brand.tagline}`,
    description: dictionary.home.heroSubtitle,
  });
}

export default async function PublicHomePage({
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

  const [technologies, paths, lessons] = await Promise.all([
    repo.listPublishedTechnologies(),
    repo.listPublishedPaths(locale),
    repo.listPublishedLessons({ locale }),
  ]);

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-10">
      <section className="flex flex-col gap-5">
        <div className="inline-flex w-fit items-center gap-2 rounded-full bg-[var(--md-sys-color-tertiary-container)] px-3.5 py-1 text-xs font-medium text-[var(--md-sys-color-on-tertiary-container)]">
          <M3Icon name="eco" className="text-base" />
          <span>{dictionary.home.badge}</span>
        </div>

        <h1 className="md-typescale-display-small max-w-[26ch] text-[var(--md-sys-color-on-surface)]">
          {dictionary.home.heroTitle}
        </h1>

        <p className="md-typescale-body-large max-w-[66ch] text-[var(--md-sys-color-on-surface-variant)]">
          {dictionary.home.heroSubtitle}
        </p>

        <HomeSearchBox
          locale={locale}
          label={dictionary.search.inputLabel}
          placeholder={dictionary.home.searchPlaceholder}
          submitLabel={dictionary.home.searchCta}
        />

        <div className="flex flex-wrap gap-3">
          <M3Button
            variant="tonal"
            href={localePath(locale, "/learn")}
            leadingIcon="menu_book"
          >
            {dictionary.home.exploreTracks}
          </M3Button>
          <M3Button
            variant="outlined"
            href={localePath(locale, "/paths")}
            leadingIcon="route"
          >
            {dictionary.home.viewPaths}
          </M3Button>
        </div>
      </section>

      <M3Divider />

      <section className="space-y-4">
        <div>
          <h2 className="md-typescale-headline-medium">
            {dictionary.home.technologiesTitle}
          </h2>
          <p className="md-typescale-body-medium text-[var(--md-sys-color-on-surface-variant)]">
            {dictionary.home.technologiesSubtitle}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {technologies.map((tech) => {
            const description =
              locale === "id" ? tech.descriptionId : tech.descriptionEn;
            return (
              <M3Card
                key={tech.id}
                variant="outlined"
                className="m3-hover-surface flex flex-col justify-between overflow-hidden"
              >
                <div>
                  <div className="flex h-36 items-center justify-center bg-[var(--md-sys-color-surface-container-low)] p-4">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={tech.iconAsset}
                      alt=""
                      width={112}
                      height={112}
                      className="h-28 w-28 rounded-xl object-contain"
                    />
                  </div>
                  <div className="space-y-2 p-5">
                    <h3 className="md-typescale-title-large">{tech.name}</h3>
                    <p className="md-typescale-body-medium text-[var(--md-sys-color-on-surface-variant)]">
                      {description}
                    </p>
                  </div>
                </div>
                <div className="px-5 pb-5">
                  <M3Button
                    variant="tonal"
                    href={localePath(locale, `/learn/${tech.slug}`)}
                    leadingIcon="arrow_forward"
                  >
                    {dictionary.home.browseLessons}
                  </M3Button>
                </div>
              </M3Card>
            );
          })}
        </div>
      </section>

      <section className="space-y-4">
        <div>
          <h2 className="md-typescale-headline-medium">
            {dictionary.home.featuredPathsTitle}
          </h2>
          <p className="md-typescale-body-medium text-[var(--md-sys-color-on-surface-variant)]">
            {dictionary.home.featuredPathsSubtitle}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {paths.map((item) => (
            <M3Card
              key={item.path.id}
              variant="filled"
              className="flex flex-col justify-between gap-4 p-5"
            >
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-xs font-medium text-[var(--md-sys-color-on-surface-variant)]">
                  <M3Icon name="route" className="text-base" />
                  <span>
                    {item.steps.length} {dictionary.home.stepsCount} ·{" "}
                    {item.path.estimatedMinutes} {dictionary.home.minutesUnit}
                  </span>
                </div>
                <h3 className="md-typescale-title-large">{item.path.title}</h3>
                <p className="md-typescale-body-medium text-[var(--md-sys-color-on-surface-variant)]">
                  {item.path.description}
                </p>
              </div>
              <div>
                <M3Button
                  variant="filled"
                  href={localePath(locale, `/paths/${item.path.slug}`)}
                  leadingIcon="play_arrow"
                >
                  {dictionary.paths.startPath}
                </M3Button>
              </div>
            </M3Card>
          ))}
        </div>
      </section>

      <section className="space-y-4">
        <div>
          <h2 className="md-typescale-headline-medium">
            {dictionary.home.recentLessonsTitle}
          </h2>
          <p className="md-typescale-body-medium text-[var(--md-sys-color-on-surface-variant)]">
            {dictionary.home.recentLessonsSubtitle}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {lessons.map((item) => (
            <M3Card
              key={item.translation.id}
              variant="outlined"
              className="flex flex-col justify-between gap-3 p-5"
            >
              <div className="space-y-1.5">
                <span className="inline-block rounded-full bg-[var(--md-sys-color-secondary-container)] px-2.5 py-0.5 text-xs font-medium text-[var(--md-sys-color-on-secondary-container)]">
                  {item.technology.name}
                </span>
                <h3 className="md-typescale-title-medium font-semibold">
                  {item.translation.title}
                </h3>
                <p className="md-typescale-body-medium text-[var(--md-sys-color-on-surface-variant)]">
                  {item.translation.summary}
                </p>
              </div>
              <div className="flex items-center justify-between pt-2">
                <span className="md-typescale-label-medium text-[var(--md-sys-color-on-surface-variant)]">
                  {dictionary.difficulty[item.lesson.difficulty]} ·{" "}
                  {item.lesson.estimatedMinutes} {dictionary.home.minutesUnit}
                </span>
                <M3Button
                  variant="text"
                  href={localePath(
                    locale,
                    `/learn/${item.technology.slug}/${item.lesson.slug}`,
                  )}
                >
                  {dictionary.catalog.readLesson}
                </M3Button>
              </div>
            </M3Card>
          ))}
        </div>
      </section>
    </div>
  );
}
