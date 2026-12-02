import { describe, expect, it } from "vitest";

import {
  extractMdxToc,
  MdxValidationError,
  validateAndParseMdx,
} from "@/lib/content/mdx-validator";

describe("MDX allow-list validator and security boundary", () => {
  it("accepts standard Markdown, GFM, headings, and allow-listed MDX components", () => {
    const source = [
      "## Semantic Regions",
      "",
      "Use `<main>` for primary content and [MDN](https://developer.mozilla.org).",
      "",
      '<Callout tone="tip" title="Accessibility tip">',
      "Screen readers jump directly to landmarks.",
      "</Callout>",
      "",
      '<PlaygroundPlaceholder title="Try landmarks" slug="html-semantic-landmarks" />',
    ].join("\n");

    const parsed = validateAndParseMdx(source);
    expect(parsed.ok).toBe(true);

    const toc = extractMdxToc(source);
    expect(toc).toEqual([
      { id: "semantic-regions", text: "Semantic Regions", depth: 2 },
    ]);
  });

  it("blocks raw HTML, script tags, imports, exports, and JS expressions", () => {
    const hostileInputs = [
      '<script>alert("xss")</script>',
      '<iframe src="https://evil.example"></iframe>',
      "import fs from 'node:fs';\n\nHello",
      "export const leak = process.env.DATABASE_URL;",
      "Hello {process.env.DATABASE_URL}",
      "<Callout>{1 + 1}</Callout>",
      "<UnknownComponent />",
      '<Callout onClick="alert(1)" title="hi">text</Callout>',
      "[Click me](javascript:alert(1))",
    ];

    for (const payload of hostileInputs) {
      const result = validateAndParseMdx(payload);
      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.errors.length).toBeGreaterThan(0);
      }
    }
  });

  it("throws MdxValidationError when strict assert helper is called on hostile MDX", () => {
    expect(() => validateAndParseMdx("<script>boom()</script>", { throwOnError: true })).toThrow(
      MdxValidationError,
    );
  });
});
