import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: vi.fn(),
    refresh: vi.fn(),
    prefetch: vi.fn(),
  }),
  usePathname: () => "/en",
  useSearchParams: () => new URLSearchParams(),
}));

import { DashboardClient } from "@/components/learning/DashboardClient";
import { LearnerAuthClient } from "@/components/learning/LearnerAuthClient";
import { LessonProgressControls } from "@/components/learning/LessonProgressControls";
import { sanitizeNextPath } from "@/lib/auth/redirect";
import { localDevPersonas } from "@/lib/auth/types";
import { SeedContentRepository } from "@/db/repositories/seed-content-repository";
import { SeedLearnerRepository } from "@/db/repositories/learner-repository";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { buildDashboardSummary } from "@/lib/learning/dashboard-service";

describe("sanitizeNextPath", () => {
  it("keeps safe internal destinations and blocks external/protocol-relative redirects", () => {
    expect(sanitizeNextPath(undefined, "en")).toBe("/en/dashboard");
    expect(sanitizeNextPath("/en/learn/html", "en")).toBe("/en/learn/html");
    expect(sanitizeNextPath("https://evil.example/phish", "en")).toBe(
      "/en/dashboard",
    );
    expect(sanitizeNextPath("//evil.example/phish", "id")).toBe("/id/dashboard");
    expect(sanitizeNextPath("/\\evil", "en")).toBe("/en/dashboard");
    expect(sanitizeNextPath("/en/login?next=/en/dashboard", "en")).toBe(
      "/en/dashboard",
    );
    expect(sanitizeNextPath("/id/register", "id")).toBe("/id/dashboard");
  });
});

describe("Learner auth and dashboard UI SSR smoke tests", () => {
  it("renders LearnerAuthClient cleanly in both login and register modes without throwing", () => {
    const enDict = getDictionary("en");
    const idDict = getDictionary("id");

    const loginHtml = renderToStaticMarkup(
      createElement(LearnerAuthClient, {
        mode: "login",
        locale: "en",
        dictionary: enDict,
        authMode: "local-dev",
        personas: localDevPersonas,
        nextPath: "/en/dashboard",
      }),
    );
    expect(loginHtml).toContain(enDict.auth.loginTitle);
    expect(loginHtml).toContain(enDict.auth.switchToRegisterLink);

    const registerHtml = renderToStaticMarkup(
      createElement(LearnerAuthClient, {
        mode: "register",
        locale: "id",
        dictionary: idDict,
        authMode: "supabase",
        personas: [],
        nextPath: "/id/dashboard",
      }),
    );
    expect(registerHtml).toContain(idDict.auth.registerTitle);
    expect(registerHtml).toContain(idDict.auth.passwordHint);
    expect(registerHtml).toContain(idDict.auth.showPassword);
  });

  it("renders LessonProgressControls guest prompt cleanly", () => {
    const enDict = getDictionary("en");
    const html = renderToStaticMarkup(
      createElement(LessonProgressControls, {
        lessonId: "lesson-html-landmarks",
        locale: "en",
        loginHref: "/en/login?next=%2Fen%2Flearn%2Fhtml%2Flandmarks",
        dashboardHref: "/en/dashboard",
        labels: enDict.lesson,
        dashboardLabel: enDict.dashboard.navLabel,
        dismissLabel: enDict.common.dismiss,
      }),
    );
    expect(html).toContain(enDict.lesson.signInToTrackTitle);
    expect(html).toContain(enDict.lesson.signInToTrackCta);
  });

  it("renders DashboardClient with populated summary in both en and id locales", async () => {
    const contentRepo = new SeedContentRepository();
    const learnerRepo = new SeedLearnerRepository();
    const learner = localDevPersonas.find((p) => p.role === "user")!;

    const [technologies, publishedLessons, publishedPaths] = await Promise.all([
      contentRepo.listPublishedTechnologies(),
      contentRepo.listPublishedLessons({ locale: "en" }),
      contentRepo.listPublishedPaths("en"),
    ]);

    const firstLesson = publishedLessons[0]!;
    await learnerRepo.recordLessonProgress({
      userId: learner.id,
      email: learner.email,
      displayName: learner.displayName,
      role: "user",
      lessonId: firstLesson.lesson.id,
      action: "complete",
      locale: "en",
    });
    await learnerRepo.setBookmark({
      userId: learner.id,
      email: learner.email,
      displayName: learner.displayName,
      role: "user",
      lessonId: firstLesson.lesson.id,
      bookmarked: true,
    });

    const [progressRecords, bookmarkRecords] = await Promise.all([
      learnerRepo.listUserProgress(learner.id),
      learnerRepo.listUserBookmarks(learner.id),
    ]);

    const summary = buildDashboardSummary({
      technologies,
      publishedLessons,
      publishedPaths,
      progressRecords,
      bookmarkRecords,
    });

    const enDict = getDictionary("en");
    const enHtml = renderToStaticMarkup(
      createElement(DashboardClient, {
        user: learner,
        locale: "en",
        dictionary: enDict,
        summary,
      }),
    );
    expect(enHtml).toContain(enDict.dashboard.title);
    expect(enHtml).toContain(enDict.dashboard.chartTitle);
    expect(enHtml).toContain(learner.displayName);
    expect(enHtml).toContain(firstLesson.translation.title);
    expect(summary.progressTimeline.length).toBeGreaterThanOrEqual(7);
    expect(summary.progressTimeline.at(-1)?.completedCumulative).toBe(1);

    const idDict = getDictionary("id");
    const idHtml = renderToStaticMarkup(
      createElement(DashboardClient, {
        user: learner,
        locale: "id",
        dictionary: idDict,
        summary,
      }),
    );
    expect(idHtml).toContain(idDict.dashboard.title);
  });
});
