import { M3Button, M3Card, M3Icon } from "@/components/m3";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import type { Locale } from "@/lib/i18n/locales";
import { localePath } from "@/lib/i18n/routing";

export function MissingTranslationNotice({
  locale,
  dictionary,
  availableLocales,
  techSlug,
  lessonSlug,
}: {
  locale: Locale;
  dictionary: Dictionary;
  availableLocales: readonly Locale[];
  techSlug: string;
  lessonSlug: string;
}) {
  return (
    <div className="mx-auto max-w-2xl py-8">
      <M3Card variant="outlined" className="p-6">
        <div className="flex items-start gap-3">
          <M3Icon
            name="translate"
            className="mt-1 text-[var(--md-sys-color-primary)]"
          />
          <div className="space-y-3">
            <h1 className="md-typescale-headline-small">
              {dictionary.lesson.missingTranslationTitle}
            </h1>
            <p className="md-typescale-body-large text-[var(--md-sys-color-on-surface-variant)]">
              {dictionary.lesson.missingTranslationBody}
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              {availableLocales.map((avail) => {
                const langName =
                  avail === "id"
                    ? dictionary.locale.indonesianName
                    : dictionary.locale.englishName;
                return (
                  <M3Button
                    key={avail}
                    variant="filled"
                    href={localePath(avail, `/learn/${techSlug}/${lessonSlug}`)}
                    leadingIcon="open_in_new"
                  >
                    {dictionary.lesson.readInAvailableLocale} {langName}
                  </M3Button>
                );
              })}
              <M3Button
                variant="tonal"
                href={localePath(locale, `/learn/${techSlug}`)}
              >
                {dictionary.lesson.backToCatalog}
              </M3Button>
            </div>
          </div>
        </div>
      </M3Card>
    </div>
  );
}
