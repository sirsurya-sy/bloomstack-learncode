import { describe, expect, it } from "vitest";

import { createValidatedSeedDataset } from "@/db/seed/data";
import { validateAndParseMdx } from "@/lib/content/mdx-validator";

describe("launch seed catalog quality gate (Task 16)", () => {
  it("contains 30 to 45 logical lessons across HTML, CSS, and JavaScript", () => {
    const dataset = createValidatedSeedDataset();
    expect(dataset.lessons.length).toBeGreaterThanOrEqual(30);
    expect(dataset.lessons.length).toBeLessThanOrEqual(45);

    const byTech = new Map<string, number>();
    for (const lesson of dataset.lessons) {
      byTech.set(lesson.technologyId, (byTech.get(lesson.technologyId) ?? 0) + 1);
    }

    expect(byTech.get("tech-html")).toBeGreaterThanOrEqual(10);
    expect(byTech.get("tech-css")).toBeGreaterThanOrEqual(10);
    expect(byTech.get("tech-js")).toBeGreaterThanOrEqual(10);
  });

  it("ensures every published translation has valid MDX, code examples, expected output, and valid slug references", () => {
    const dataset = createValidatedSeedDataset();
    const validLessonSlugs = new Set(dataset.lessons.map((l) => l.slug));

    for (const lesson of dataset.lessons) {
      for (const prereq of lesson.prerequisites) {
        expect(validLessonSlugs.has(prereq)).toBe(true);
      }
      for (const related of lesson.relatedSlugs) {
        expect(validLessonSlugs.has(related)).toBe(true);
      }
    }

    const published = dataset.lessonTranslations.filter(
      (tr) => tr.status === "published",
    );
    expect(published.length).toBeGreaterThanOrEqual(60);

    for (const tr of published) {
      const mdx = validateAndParseMdx(tr.mdxBody);
      expect(mdx.ok).toBe(true);
      expect(tr.expectedOutput.trim().length).toBeGreaterThan(5);

      const examples = dataset.codeExamples.filter(
        (ex) => ex.lessonTranslationId === tr.id,
      );
      expect(examples.length).toBeGreaterThanOrEqual(1);
    }
  });
});
