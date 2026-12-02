import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { MissingTranslationNotice } from "@/components/learning/MissingTranslationNotice";
import { getDictionary } from "@/lib/i18n/dictionaries";

describe("MissingTranslationNotice", () => {
  it("stays in the active locale and links to available published locales without mixing lesson text", () => {
    const dictionary = getDictionary("id");
    const html = renderToStaticMarkup(
      MissingTranslationNotice({
        locale: "id",
        dictionary,
        availableLocales: ["en"],
        techSlug: "css",
        lessonSlug: "css-flexbox-layout",
      }),
    );

    expect(html).toContain(dictionary.lesson.missingTranslationTitle);
    expect(html).toContain("/en/learn/css/css-flexbox-layout");
    expect(html).toContain("/id/learn/css");
  });
});
