import { describe, expect, it } from "vitest";

import { defaultLocale, isSupportedLocale, supportedLocales } from "@/lib/i18n/locales";

describe("locale configuration", () => {
  it("uses English as the default public locale", () => {
    expect(defaultLocale).toBe("en");
  });

  it("recognizes the two locales defined by the PRD", () => {
    expect(supportedLocales).toEqual(["en", "id"]);
    expect(isSupportedLocale("en")).toBe(true);
    expect(isSupportedLocale("id")).toBe(true);
    expect(isSupportedLocale("fr")).toBe(false);
  });
});
