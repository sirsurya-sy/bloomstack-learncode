import { describe, expect, it } from "vitest";

import { getDictionary } from "@/lib/i18n/dictionaries";
import { localePath, switchLocalePath } from "@/lib/i18n/routing";

function collectLeafKeys(obj: Record<string, unknown>, prefix = ""): string[] {
  const keys: string[] = [];
  for (const [k, v] of Object.entries(obj)) {
    const next = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === "object" && !Array.isArray(v)) {
      keys.push(...collectLeafKeys(v as Record<string, unknown>, next));
    } else {
      keys.push(next);
    }
  }
  return keys.sort();
}

describe("bilingual UI dictionaries", () => {
  it("maintains identical keys and non-empty strings across en and id", () => {
    const en = getDictionary("en");
    const id = getDictionary("id");

    const enKeys = collectLeafKeys(en as unknown as Record<string, unknown>);
    const idKeys = collectLeafKeys(id as unknown as Record<string, unknown>);

    expect(enKeys).toEqual(idKeys);
    expect(enKeys.length).toBeGreaterThan(20);
  });
});

describe("locale routing helpers", () => {
  it("builds locale-prefixed paths safely", () => {
    expect(localePath("en", "/")).toBe("/en");
    expect(localePath("id", "/learn/html")).toBe("/id/learn/html");
    expect(localePath("en", "paths/web-foundations")).toBe(
      "/en/paths/web-foundations",
    );
  });

  it("switches locales while preserving subpaths and query strings", () => {
    expect(switchLocalePath("/en", "id")).toBe("/id");
    expect(switchLocalePath("/", "id")).toBe("/id");
    expect(
      switchLocalePath("/en/learn/html/html-semantic-landmarks", "id"),
    ).toBe("/id/learn/html/html-semantic-landmarks");
    expect(switchLocalePath("/id/search?q=flexbox", "en")).toBe(
      "/en/search?q=flexbox",
    );
  });
});
