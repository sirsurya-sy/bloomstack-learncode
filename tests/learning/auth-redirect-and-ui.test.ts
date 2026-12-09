import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  useParams: () => ({ locale: "en" }),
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
import {
  computeNiceYAxis,
  LearningProgressChart,
} from "@/components/learning/LearningProgressChart";
import { LessonProgressControls } from "@/components/learning/LessonProgressControls";
import { LessonReadingProgressBar } from "@/components/learning/LessonReadingProgressBar";
import {
  M3CircularProgressRing,
  M3LinearProgress,
  M3LoadingIndicator,
} from "@/components/m3";
import { getAdminNavActiveState } from "@/components/m3/navigation";
import { AppLaunchIntro } from "@/components/transitions/AppLaunchIntro";
import { PageLoadingState } from "@/components/ui/PageLoadingState";
import { sanitizeNextPath } from "@/lib/auth/redirect";
import { localDevPersonas } from "@/lib/auth/types";
import { SeedContentRepository } from "@/db/repositories/seed-content-repository";
import { SeedLearnerRepository } from "@/db/repositories/learner-repository";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { buildDashboardSummary } from "@/lib/learning/dashboard-service";
import { computeLessonReadingPercent } from "@/lib/learning/reading-progress";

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
    expect(idHtml).toContain(idDict.dashboard.quizMasteryLabel ?? "");
    expect(idHtml).not.toContain('href="/id/admin"');
    expect(summary.progressTimeline.at(-1)?.engagedOnDay).toBeTypeOf("number");

    const superAdmin = localDevPersonas.find((p) => p.role === "super_admin")!;
    const adminDashboardHtml = renderToStaticMarkup(
      createElement(DashboardClient, {
        user: superAdmin,
        locale: "id",
        dictionary: idDict,
        summary,
      }),
    );
    expect(adminDashboardHtml).toContain('href="/id/admin"');
    expect(adminDashboardHtml).toContain(idDict.admin.navPanelLabel);
  });

  it("renders M3 Expressive loading indicators, wavy progress, circular ring, and launch intro", () => {
    const enDict = getDictionary("en");

    const loadingHtml = renderToStaticMarkup(
      createElement(M3LoadingIndicator, {
        variant: "uncontained",
        size: "responsive",
        ariaLabel: "Loading workspace",
      }),
    );
    expect(loadingHtml).toContain("m3-loading-indicator");
    expect(loadingHtml).toContain("m3-loading-shape");
    expect(loadingHtml).toContain("clamp(72px,13vmin,116px)");
    expect(loadingHtml).not.toContain("bg-[var(--md-sys-color-primary-container)]");

    const linearWavyHtml = renderToStaticMarkup(
      createElement(M3LinearProgress, {
        value: 64,
        max: 100,
        variant: "wavy",
        showStopIndicator: true,
        ariaLabel: "Lesson completion",
      }),
    );
    expect(linearWavyHtml).toContain('aria-valuenow="64"');
    expect(linearWavyHtml).toContain("m3-wavy-wave");

    const linearOnceHtml = renderToStaticMarkup(
      createElement(M3LinearProgress, {
        indeterminate: true,
        variant: "wavy",
        ariaLabel: "Route progress",
      }),
    );
    expect(linearOnceHtml).toContain("m3-wavy-once");
    expect(linearOnceHtml).not.toContain("m3-wavy-indeterminate");

    const ringHtml = renderToStaticMarkup(
      createElement(M3CircularProgressRing, {
        value: 75,
        max: 100,
        centerLabel: "75%",
        ariaLabel: "Overall mastery",
      }),
    );
    expect(ringHtml).toContain('role="progressbar"');
    expect(ringHtml).toContain("75%");

    const skeletonHtml = renderToStaticMarkup(
      createElement(PageLoadingState, { kind: "dashboard" }),
    );
    expect(skeletonHtml).toContain("page-loading-dashboard");
    expect(skeletonHtml).toContain(enDict.loading.dashboardTitle);

    const launchHtml = renderToStaticMarkup(
      createElement(AppLaunchIntro, {
        brandName: enDict.brand.name,
        statusLabel: enDict.loading.launchStatus,
        ariaLabel: enDict.loading.launchAriaLabel,
      }),
    );
    expect(launchHtml).toContain("app-launch-intro");
    expect(launchHtml).toContain("m3-loading-indicator");
    expect(launchHtml).toContain("clamp(72px,13vmin,116px)");
    expect(launchHtml).not.toContain("rounded-[28px]");
    expect(launchHtml).toContain(enDict.loading.launchStatus);

    const readingHtml = renderToStaticMarkup(
      createElement(LessonReadingProgressBar, {
        targetId: "lesson-article",
        title: "Semantic Landmarks",
        label: enDict.loading.readingProgressLabel,
      }),
    );
    expect(readingHtml).toContain("lesson-reading-progress");

    const adminSkeletonHtml = renderToStaticMarkup(
      createElement(PageLoadingState, { kind: "admin" }),
    );
    expect(adminSkeletonHtml).toContain("page-loading-admin");
    expect(adminSkeletonHtml).toContain("Loading admin workspace...");
  });

  it("resolves exact Admin CMS navigation marks without dual-highlighting New Lesson", () => {
    expect(getAdminNavActiveState("/en/admin", "en")).toEqual({
      queue: true,
      newLesson: false,
      paths: false,
      audit: false,
    });
    expect(getAdminNavActiveState("/en/admin/lessons/new", "en")).toEqual({
      queue: false,
      newLesson: true,
      paths: false,
      audit: false,
    });
    expect(
      getAdminNavActiveState("/en/admin/lessons/lesson-html-landmarks", "en"),
    ).toEqual({
      queue: true,
      newLesson: false,
      paths: false,
      audit: false,
    });
    expect(getAdminNavActiveState("/id/admin/paths", "id")).toEqual({
      queue: false,
      newLesson: false,
      paths: true,
      audit: false,
    });
    expect(getAdminNavActiveState("/id/admin/audit/", "id")).toEqual({
      queue: false,
      newLesson: false,
      paths: false,
      audit: true,
    });
  });

  it("enforces reading + quiz gating for 100% progress and spacious scrollable chart axes", () => {
    expect(
      computeLessonReadingPercent({
        maxReadRatio: 0.5,
        hasQuiz: true,
        quizPassed: false,
        isCompleted: false,
      }),
    ).toBe(40);
    expect(
      computeLessonReadingPercent({
        maxReadRatio: 1,
        hasQuiz: true,
        quizPassed: false,
        isCompleted: true,
      }),
    ).toBe(80);
    expect(
      computeLessonReadingPercent({
        maxReadRatio: 0.5,
        hasQuiz: true,
        quizPassed: true,
        isCompleted: false,
      }),
    ).toBe(60);
    expect(
      computeLessonReadingPercent({
        maxReadRatio: 1,
        hasQuiz: true,
        quizPassed: true,
        isCompleted: false,
      }),
    ).toBe(100);
    expect(
      computeLessonReadingPercent({
        maxReadRatio: 1,
        hasQuiz: false,
        quizPassed: false,
        isCompleted: false,
      }),
    ).toBe(100);

    const axisSmall = computeNiceYAxis(0);
    expect(axisSmall.yMax).toBeGreaterThanOrEqual(4);
    const axisSeven = computeNiceYAxis(7);
    expect(axisSeven.yMax).toBeGreaterThanOrEqual(10);

    const enDict = getDictionary("en");
    const chartHtml = renderToStaticMarkup(
      createElement(LearningProgressChart, {
        locale: "en",
        labels: enDict.dashboard,
        timeline: [
          {
            dateKey: "2026-12-03",
            completedCumulative: 0,
            engagedCumulative: 0,
            completedOnDay: 0,
            quizzesPassedCumulative: 0,
            engagedOnDay: 0,
            quizzesPassedOnDay: 0,
          },
          {
            dateKey: "2026-12-04",
            completedCumulative: 3,
            engagedCumulative: 7,
            completedOnDay: 3,
            quizzesPassedCumulative: 3,
            engagedOnDay: 7,
            quizzesPassedOnDay: 3,
          },
          {
            dateKey: "2026-12-05",
            completedCumulative: 3,
            engagedCumulative: 7,
            completedOnDay: 0,
            quizzesPassedCumulative: 3,
            engagedOnDay: 0,
            quizzesPassedOnDay: 0,
          },
        ],
      }),
    );
    expect(chartHtml).toContain("dashboard-chart-scroll");
    expect(chartHtml).toContain("dashboard-chart-scroll-left");
    expect(chartHtml).toContain("dashboard-chart-scroll-right");
  });
});
