import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { ValidatedMdxContent } from "@/lib/content/mdx-renderer";
import { getDictionary } from "@/lib/i18n/dictionaries";

describe("ValidatedMdxContent renderer", () => {
  it("renders headings with TOC ids and allow-listed components cleanly", () => {
    const dictionary = getDictionary("en");
    const html = renderToStaticMarkup(
      ValidatedMdxContent({
        source: [
          "## Overview",
          "",
          '<Callout tone="tip" title="Tip">Use landmarks.</Callout>',
          "",
          '<PlaygroundPlaceholder title="Try it" slug="html-semantic-landmarks" html="<main>Hi</main>" />',
        ].join("\n"),
        ctx: { locale: "en", dictionary },
      }),
    );

    expect(html).toContain('id="overview"');
    expect(html).toContain("Use landmarks.");
    expect(html).toContain("/en/playground?lesson=html-semantic-landmarks");
  });

  it("hides validation internals from guests while exposing diagnostics to editors", () => {
    const dictionary = getDictionary("en");
    const hostile = "<script>alert(1)</script>";

    const guestHtml = renderToStaticMarkup(
      ValidatedMdxContent({
        source: hostile,
        ctx: { locale: "en", dictionary },
        mode: "guest",
      }),
    );
    expect(guestHtml).toContain(dictionary.lesson.renderErrorGuestTitle);
    expect(guestHtml).not.toContain("MDX Validation Errors");
    expect(guestHtml).not.toContain("allow-list");
    expect(guestHtml).not.toContain("<script>");

    const editorHtml = renderToStaticMarkup(
      ValidatedMdxContent({
        source: hostile,
        ctx: { locale: "en", dictionary },
        mode: "editor",
      }),
    );
    expect(editorHtml).toContain("MDX Validation Errors");
    expect(editorHtml).toContain("is not in the MDX allow-list");
    expect(editorHtml).not.toContain("<script>");
  });
});
