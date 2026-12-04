import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

let activeCookieValue: string | undefined;

vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) =>
      name === "bloomstack_dev_session" && activeCookieValue
        ? { name, value: activeCookieValue }
        : undefined,
  }),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: vi.fn(),
    refresh: vi.fn(),
    prefetch: vi.fn(),
  }),
  usePathname: () => "/en",
  useSearchParams: () => new URLSearchParams(),
}));

import { GET as quizGetHandler, POST as quizPostHandler } from "@/app/api/quizzes/route";
import { DELETE as snippetDeleteHandler } from "@/app/api/snippets/[snippetId]/route";
import { GET as snippetsGetHandler, POST as snippetsPostHandler } from "@/app/api/snippets/route";
import { LessonQuizSection } from "@/components/learning/LessonQuizSection";
import { SaveSnippetAction } from "@/components/playground/SaveSnippetAction";
import { SeedLearnerRepository } from "@/db/repositories/learner-repository";
import { SeedContentRepository } from "@/db/repositories/seed-content-repository";
import { createValidatedSeedDataset } from "@/db/seed/data";
import { createLocalDevSessionToken } from "@/lib/auth/local-dev-token";
import type { AuthUser } from "@/lib/auth/types";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { buildDashboardSummary } from "@/lib/learning/dashboard-service";
import { getLessonQuiz, gradeLessonQuiz } from "@/lib/learning/lesson-quizzes";

describe("Bilingual lesson quiz bank and server grading", () => {
  it("provides valid bilingual quiz questions for every published lesson in the seed catalog", () => {
    const dataset = createValidatedSeedDataset();
    const publishedLessonIds = new Set(
      dataset.lessonTranslations
        .filter((tr) => tr.status === "published")
        .map((tr) => tr.lessonId),
    );

    for (const lessonId of publishedLessonIds) {
      const enQuiz = getLessonQuiz(lessonId, "en");
      const idQuiz = getLessonQuiz(lessonId, "id");
      expect(enQuiz, `Missing EN quiz for ${lessonId}`).not.toBeNull();
      expect(idQuiz, `Missing ID quiz for ${lessonId}`).not.toBeNull();
      expect(enQuiz!.questions.length).toBeGreaterThanOrEqual(2);
      expect(idQuiz!.questions.length).toBe(enQuiz!.questions.length);

      for (let i = 0; i < enQuiz!.questions.length; i++) {
        const eqItem = enQuiz!.questions[i]!;
        const idItem = idQuiz!.questions[i]!;
        expect(eqItem.prompt.trim().length).toBeGreaterThan(5);
        expect(idItem.prompt.trim().length).toBeGreaterThan(5);
        expect(eqItem.options.length).toBeGreaterThanOrEqual(3);
        expect(idItem.options.length).toBe(eqItem.options.length);
        expect(eqItem.correctIndex).toBeGreaterThanOrEqual(0);
        expect(eqItem.correctIndex).toBeLessThan(eqItem.options.length);
        expect(idItem.correctIndex).toBe(eqItem.correctIndex);
      }
    }
  });

  it("grades quiz submissions authoritatively and builds dashboard quiz & snippet summaries", async () => {
    const enQuiz = getLessonQuiz("lesson-html-landmarks", "en")!;
    const answersAllRight = Object.fromEntries(
      enQuiz.questions.map((item) => [item.id, item.correctIndex]),
    );
    const passGrade = gradeLessonQuiz("lesson-html-landmarks", "en", answersAllRight)!;
    expect(passGrade.passed).toBe(true);
    expect(passGrade.score).toBe(enQuiz.questions.length);

    const wrongAnswers = Object.fromEntries(
      enQuiz.questions.map((item) => [item.id, (item.correctIndex + 1) % item.options.length]),
    );
    const failGrade = gradeLessonQuiz("lesson-html-landmarks", "en", wrongAnswers)!;
    expect(failGrade.passed).toBe(false);
    expect(failGrade.score).toBe(0);

    const contentRepo = new SeedContentRepository();
    const learnerRepo = new SeedLearnerRepository();
    const [technologies, publishedLessons, publishedPaths] = await Promise.all([
      contentRepo.listPublishedTechnologies(),
      contentRepo.listPublishedLessons({ locale: "en" }),
      contentRepo.listPublishedPaths("en"),
    ]);

    await learnerRepo.recordLessonProgress({
      userId: "u-phase5",
      email: "phase5@example.com",
      displayName: "Phase Five Learner",
      role: "user",
      lessonId: "lesson-html-landmarks",
      action: "complete",
      locale: "en",
    });
    await learnerRepo.saveQuizAttempt({
      userId: "u-phase5",
      email: "phase5@example.com",
      displayName: "Phase Five Learner",
      role: "user",
      lessonId: "lesson-html-landmarks",
      locale: "en",
      score: passGrade.score,
      totalQuestions: passGrade.totalQuestions,
      selectedAnswers: passGrade.sanitizedAnswers,
      passed: passGrade.passed,
    });
    const snippet = await learnerRepo.saveCodeSnippet({
      userId: "u-phase5",
      email: "phase5@example.com",
      displayName: "Phase Five Learner",
      role: "user",
      lessonId: "lesson-html-landmarks",
      title: "Landmarks Card Demo",
      html: "<main>Hello</main>",
      css: "main { color: green; }",
      js: "",
    });
    expect(snippet?.id).toBeTruthy();

    const [progressRecords, bookmarkRecords, quizAttempts, codeSnippets] =
      await Promise.all([
        learnerRepo.listUserProgress("u-phase5"),
        learnerRepo.listUserBookmarks("u-phase5"),
        learnerRepo.listUserQuizAttempts("u-phase5"),
        learnerRepo.listUserSnippets("u-phase5"),
      ]);

    const summary = buildDashboardSummary({
      technologies,
      publishedLessons,
      publishedPaths,
      progressRecords,
      bookmarkRecords,
      quizAttempts,
      codeSnippets,
    });

    expect(summary.passedQuizzesCount).toBe(1);
    expect(summary.journeyItems[0]?.quizScore?.score).toBe(passGrade.score);
    expect(summary.savedSnippets).toHaveLength(1);
    expect(summary.savedSnippets[0]?.lessonSummary?.lesson.id).toBe(
      "lesson-html-landmarks",
    );
  });
});

describe("Quiz and code snippet HTTP API boundaries and tenant isolation", () => {
  const originalEnv = { ...process.env };
  const userA: AuthUser = {
    id: "dev-user-alpha",
    email: "alpha@example.com",
    displayName: "Alpha Learner",
    role: "user",
  };
  const userB: AuthUser = {
    id: "dev-user-beta",
    email: "beta@example.com",
    displayName: "Beta Learner",
    role: "user",
  };

  beforeEach(() => {
    vi.stubEnv("NODE_ENV", "test");
    vi.stubEnv("CONTENT_SOURCE", "seed");
    vi.stubEnv("AUTH_MODE", "local-dev");
    vi.stubEnv("LOCAL_DEV_SESSION_SECRET", "test-learner-api-secret-012345");
    activeCookieValue = undefined;
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    process.env = { ...originalEnv };
    activeCookieValue = undefined;
  });

  it("blocks unauthenticated quiz & snippet mutations and grades authenticated quiz submissions", async () => {
    const unauthQuiz = await quizPostHandler(
      new Request("http://localhost/api/quizzes", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          lessonId: "lesson-html-landmarks",
          locale: "en",
          answers: {},
        }),
      }),
    );
    expect(unauthQuiz.status).toBe(401);

    const unauthSnippet = await snippetsPostHandler(
      new Request("http://localhost/api/snippets", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ title: "Demo", html: "<p>Hi</p>" }),
      }),
    );
    expect(unauthSnippet.status).toBe(401);

    activeCookieValue = createLocalDevSessionToken(userA);

    const quiz = getLessonQuiz("lesson-html-landmarks", "en")!;
    const answers = Object.fromEntries(
      quiz.questions.map((q) => [q.id, q.correctIndex]),
    );
    const submitRes = await quizPostHandler(
      new Request("http://localhost/api/quizzes", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          lessonId: "lesson-html-landmarks",
          locale: "en",
          answers,
        }),
      }),
    );
    expect(submitRes.status).toBe(200);
    const submitJson = (await submitRes.json()) as {
      attempt: { passed: boolean; score: number };
    };
    expect(submitJson.attempt.passed).toBe(true);
    expect(submitJson.attempt.score).toBe(quiz.questions.length);

    const getAttempt = await quizGetHandler(
      new Request("http://localhost/api/quizzes?lessonId=lesson-html-landmarks"),
    );
    expect(getAttempt.status).toBe(200);
    const getAttemptJson = (await getAttempt.json()) as {
      authenticated: boolean;
      attempt: { score: number } | null;
    };
    expect(getAttemptJson.authenticated).toBe(true);
    expect(getAttemptJson.attempt?.score).toBe(quiz.questions.length);
  });

  it("isolates saved snippets strictly to the owning learner", async () => {
    activeCookieValue = createLocalDevSessionToken(userA);
    const createRes = await snippetsPostHandler(
      new Request("http://localhost/api/snippets", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          lessonId: "lesson-css-flexbox",
          title: "Flex Center Card",
          html: "<div class='box'>Hi</div>",
          css: ".box { display: flex; }",
          js: "",
        }),
      }),
    );
    expect(createRes.status).toBe(201);
    const created = (await createRes.json()) as {
      snippet: { id: string; userId: string };
    };
    expect(created.snippet.userId).toBe(userA.id);

    // User B cannot list, overwrite, or delete User A's snippet
    activeCookieValue = createLocalDevSessionToken(userB);
    const listB = await snippetsGetHandler(new Request("http://localhost/api/snippets"));
    const listBJson = (await listB.json()) as { items: Array<{ id: string }> };
    expect(listBJson.items.some((s) => s.id === created.snippet.id)).toBe(false);

    const hijackUpdate = await snippetsPostHandler(
      new Request("http://localhost/api/snippets", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          id: created.snippet.id,
          title: "Hijacked",
          html: "<p>bad</p>",
        }),
      }),
    );
    expect(hijackUpdate.status).toBe(404);

    const hijackDelete = await snippetDeleteHandler(
      new Request(`http://localhost/api/snippets/${created.snippet.id}`, {
        method: "DELETE",
      }),
      { params: Promise.resolve({ snippetId: created.snippet.id }) },
    );
    expect(hijackDelete.status).toBe(404);

    // User A can update and delete their own snippet cleanly
    activeCookieValue = createLocalDevSessionToken(userA);
    const ownerUpdate = await snippetsPostHandler(
      new Request("http://localhost/api/snippets", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          id: created.snippet.id,
          lessonId: "lesson-css-flexbox",
          title: "Flex Center Card v2",
          html: "<div class='box'>Updated</div>",
          css: ".box { display: flex; gap: 1rem; }",
          js: "",
        }),
      }),
    );
    expect(ownerUpdate.status).toBe(200);

    const ownerDelete = await snippetDeleteHandler(
      new Request(`http://localhost/api/snippets/${created.snippet.id}`, {
        method: "DELETE",
      }),
      { params: Promise.resolve({ snippetId: created.snippet.id }) },
    );
    expect(ownerDelete.status).toBe(200);
  });
});

describe("Phase 5 UI SSR smoke rendering", () => {
  it("renders LessonQuizSection and SaveSnippetAction cleanly in both en and id", () => {
    const enDict = getDictionary("en");
    const idDict = getDictionary("id");
    const enQuiz = getLessonQuiz("lesson-html-landmarks", "en")!;
    const idQuiz = getLessonQuiz("lesson-html-landmarks", "id")!;

    const enQuizHtml = renderToStaticMarkup(
      createElement(LessonQuizSection, {
        quiz: enQuiz,
        lessonId: "lesson-html-landmarks",
        locale: "en",
        loginHref: "/en/login",
        labels: enDict.lessonQuiz,
        dismissLabel: enDict.common.dismiss,
      }),
    );
    expect(enQuizHtml).toContain(enDict.lessonQuiz.title);
    expect(enQuizHtml).toContain("landmarks should a single HTML document contain");

    const idQuizHtml = renderToStaticMarkup(
      createElement(LessonQuizSection, {
        quiz: idQuiz,
        lessonId: "lesson-html-landmarks",
        locale: "id",
        loginHref: "/id/login",
        labels: idDict.lessonQuiz,
        dismissLabel: idDict.common.dismiss,
      }),
    );
    expect(idQuizHtml).toContain(idDict.lessonQuiz.title);

    const snippetBtnHtml = renderToStaticMarkup(
      createElement(SaveSnippetAction, {
        locale: "en",
        lessonId: "lesson-html-landmarks",
        defaultTitle: "Sample Snippet",
        html: "<main>Hi</main>",
        css: "",
        js: "",
        loginNextHref: "/en/playground",
        labels: enDict.snippets,
        signInCta: enDict.auth.signInLink,
        dismissLabel: enDict.common.dismiss,
      }),
    );
    expect(snippetBtnHtml).toContain(enDict.snippets.saveButton);
  });
});
