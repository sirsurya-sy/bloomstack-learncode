import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { POST as registerHandler } from "@/app/api/auth/register/route";
import { POST as bookmarkHandler } from "@/app/api/bookmarks/route";
import { GET as progressGetHandler, POST as progressPostHandler } from "@/app/api/progress/route";
import { SeedLearnerRepository } from "@/db/repositories/learner-repository";
import { SeedContentRepository } from "@/db/repositories/seed-content-repository";
import { createValidatedSeedDataset } from "@/db/seed/data";
import { createLocalDevSessionToken } from "@/lib/auth/local-dev-token";
import { SESSION_COOKIE_NAME } from "@/lib/auth/types";
import { buildDashboardSummary } from "@/lib/learning/dashboard-service";
import type { Role } from "@/lib/permissions/rbac";

let activeCookieValue: string | undefined;

vi.mock("next/headers", () => ({
  cookies: vi.fn(async () => ({
    get(name: string) {
      if (name !== SESSION_COOKIE_NAME || !activeCookieValue) {
        return undefined;
      }
      return { name, value: activeCookieValue };
    },
    getAll() {
      return activeCookieValue
        ? [{ name: SESSION_COOKIE_NAME, value: activeCookieValue }]
        : [];
    },
    set() {
      // No-op in route test harness
    },
  })),
}));

function setSession(userId: string, role: Role) {
  activeCookieValue = createLocalDevSessionToken({
    id: userId,
    email: `${userId}@bloomstack.local`,
    displayName: `User ${userId}`,
    role,
  });
}

describe("Learner progress repository and dashboard aggregation", () => {
  let learnerRepo: SeedLearnerRepository;

  beforeEach(() => {
    learnerRepo = new SeedLearnerRepository();
  });

  it("tracks visit, completion, idempotent visit after complete, reset, and per-user isolation", async () => {
    const alice = {
      userId: "user-alice",
      email: "alice@example.com",
      displayName: "Alice",
      role: "user" as const,
    };
    const bob = {
      userId: "user-bob",
      email: "bob@example.com",
      displayName: "Bob",
      role: "user" as const,
    };

    const visit = await learnerRepo.recordLessonProgress({
      ...alice,
      lessonId: "lesson-html-landmarks",
      action: "visit",
      locale: "en",
    });
    expect(visit.status).toBe("in_progress");
    expect(visit.completedAt).toBeNull();

    const completed = await learnerRepo.recordLessonProgress({
      ...alice,
      lessonId: "lesson-html-landmarks",
      action: "complete",
      locale: "en",
    });
    expect(completed.status).toBe("completed");
    expect(completed.completedAt).toBeTruthy();

    // Revisiting a completed lesson keeps it completed without erasing completedAt
    const revisit = await learnerRepo.recordLessonProgress({
      ...alice,
      lessonId: "lesson-html-landmarks",
      action: "visit",
      locale: "id",
    });
    expect(revisit.status).toBe("completed");
    expect(revisit.completedAt).toBe(completed.completedAt);
    expect(revisit.lastLocale).toBe("id");

    // User isolation: Bob sees zero progress from Alice
    const bobState = await learnerRepo.getLessonProgressState(
      bob.userId,
      "lesson-html-landmarks",
    );
    expect(bobState.status).toBe("not_started");
    expect(bobState.bookmarked).toBe(false);

    // Explicit reset transitions back to in_progress
    const reset = await learnerRepo.recordLessonProgress({
      ...alice,
      lessonId: "lesson-html-landmarks",
      action: "reset",
      locale: "en",
    });
    expect(reset.status).toBe("in_progress");
    expect(reset.completedAt).toBeNull();
  });

  it("toggles bookmarks cleanly per user", async () => {
    const user = {
      userId: "user-bookmark",
      email: "bm@example.com",
      displayName: "Bookmark Tester",
      role: "user" as const,
    };

    const added = await learnerRepo.setBookmark({
      ...user,
      lessonId: "lesson-css-flexbox",
      bookmarked: true,
    });
    expect(added.bookmarked).toBe(true);

    const list1 = await learnerRepo.listUserBookmarks(user.userId);
    expect(list1).toHaveLength(1);
    expect(list1[0]?.lessonId).toBe("lesson-css-flexbox");

    const removed = await learnerRepo.setBookmark({
      ...user,
      lessonId: "lesson-css-flexbox",
      bookmarked: false,
    });
    expect(removed.bookmarked).toBe(false);
    expect(await learnerRepo.listUserBookmarks(user.userId)).toHaveLength(0);
  });

  it("builds accurate dashboard summary for technologies, paths, journey timeline, and continue card", async () => {
    const contentRepo = new SeedContentRepository(createValidatedSeedDataset());
    const [technologies, publishedLessons, publishedPaths] = await Promise.all([
      contentRepo.listPublishedTechnologies(),
      contentRepo.listPublishedLessons({ locale: "en", includeBody: false }),
      contentRepo.listPublishedPaths("en"),
    ]);

    const firstStep = publishedPaths[0]?.steps[0];
    const secondStep = publishedPaths[0]?.steps[1];
    expect(firstStep).toBeDefined();
    expect(secondStep).toBeDefined();

    await learnerRepo.recordLessonProgress({
      userId: "u1",
      email: "u1@example.com",
      displayName: "Learner One",
      role: "user",
      lessonId: firstStep!.lesson.id,
      action: "complete",
      locale: "en",
    });
    await learnerRepo.recordLessonProgress({
      userId: "u1",
      email: "u1@example.com",
      displayName: "Learner One",
      role: "user",
      lessonId: secondStep!.lesson.id,
      action: "visit",
      locale: "en",
    });
    await learnerRepo.setBookmark({
      userId: "u1",
      email: "u1@example.com",
      displayName: "Learner One",
      role: "user",
      lessonId: firstStep!.lesson.id,
      bookmarked: true,
    });

    const [progressRecords, bookmarkRecords] = await Promise.all([
      learnerRepo.listUserProgress("u1"),
      learnerRepo.listUserBookmarks("u1"),
    ]);

    const summary = buildDashboardSummary({
      technologies,
      publishedLessons,
      publishedPaths,
      progressRecords,
      bookmarkRecords,
    });

    expect(summary.completedLessonsCount).toBe(1);
    expect(summary.inProgressLessonsCount).toBe(1);
    expect(summary.completedMinutes).toBe(firstStep!.lesson.estimatedMinutes);
    expect(summary.continueLesson?.lesson.id).toBe(secondStep!.lesson.id);
    expect(summary.journeyItems).toHaveLength(1);
    expect(summary.journeyItems[0]?.summary.lesson.id).toBe(firstStep!.lesson.id);
    expect(summary.bookmarkedItems).toHaveLength(1);
    expect(summary.pathProgress[0]?.completedSteps).toBeGreaterThanOrEqual(1);
    expect(summary.pathProgress[0]?.nextStep?.lesson.id).toBe(secondStep!.lesson.id);

    // Timeline tracks 30+ days for horizontal scrolling and drops daily counts
    // back to 0 on days when no learning activity occurred
    expect(summary.progressTimeline.length).toBeGreaterThanOrEqual(30);
    const yesterdayISO = new Date(Date.now() - 86_400_000)
      .toISOString()
      .slice(0, 10);
    const threeDaysAgoISO = new Date(Date.now() - 3 * 86_400_000)
      .toISOString()
      .slice(0, 10);
    const syntheticSummary = buildDashboardSummary({
      technologies,
      publishedLessons,
      publishedPaths,
      progressRecords: [
        {
          id: "p1",
          userId: "u-hist",
          lessonId: firstStep!.lesson.id,
          status: "completed",
          lastLocale: "en",
          lastVisitedAt: `${threeDaysAgoISO}T10:00:00.000Z`,
          completedAt: `${threeDaysAgoISO}T10:15:00.000Z`,
        },
        {
          id: "p2",
          userId: "u-hist",
          lessonId: secondStep!.lesson.id,
          status: "in_progress",
          lastLocale: "en",
          lastVisitedAt: `${threeDaysAgoISO}T11:00:00.000Z`,
          completedAt: null,
        },
      ],
      bookmarkRecords: [],
    });
    const activePoint = syntheticSummary.progressTimeline.find(
      (pt) => pt.dateKey === threeDaysAgoISO,
    );
    const inactiveNextDay = syntheticSummary.progressTimeline.find(
      (pt) => pt.dateKey === yesterdayISO,
    );
    expect(activePoint?.completedOnDay).toBe(1);
    expect(activePoint?.engagedOnDay).toBe(2);
    expect(inactiveNextDay?.completedOnDay).toBe(0);
    expect(inactiveNextDay?.engagedOnDay).toBe(0);
  });
});

describe("Learner auth and progress HTTP API boundaries", () => {
  const originalEnv = { ...process.env };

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

  it("blocks unauthenticated POSTs to /api/progress and /api/bookmarks with 401 and rejects unpublished lessons with 404", async () => {
    const unauthProgress = await progressPostHandler(
      new Request("http://localhost/api/progress", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          lessonId: "lesson-html-landmarks",
          action: "complete",
          locale: "en",
        }),
      }),
    );
    expect(unauthProgress.status).toBe(401);

    const unauthBookmark = await bookmarkHandler(
      new Request("http://localhost/api/bookmarks", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          lessonId: "lesson-html-landmarks",
          bookmarked: true,
        }),
      }),
    );
    expect(unauthBookmark.status).toBe(401);

    setSession("api-learner-1", "user");

    // Draft-only / unknown lessonId must fail with 404
    const draftRes = await progressPostHandler(
      new Request("http://localhost/api/progress", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          lessonId: "lesson-css-grid",
          action: "complete",
          locale: "en",
        }),
      }),
    );
    expect(draftRes.status).toBe(404);

    // Valid published lesson succeeds and GET reflects updated state
    const okProgress = await progressPostHandler(
      new Request("http://localhost/api/progress", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          lessonId: "lesson-html-landmarks",
          action: "complete",
          locale: "en",
        }),
      }),
    );
    expect(okProgress.status).toBe(200);

    const okBookmark = await bookmarkHandler(
      new Request("http://localhost/api/bookmarks", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          lessonId: "lesson-html-landmarks",
          bookmarked: true,
        }),
      }),
    );
    expect(okBookmark.status).toBe(200);

    const getRes = await progressGetHandler(
      new Request(
        "http://localhost/api/progress?lessonId=lesson-html-landmarks",
      ),
    );
    const getBody = (await getRes.json()) as {
      authenticated: boolean;
      status: string;
      bookmarked: boolean;
    };
    expect(getBody.authenticated).toBe(true);
    expect(getBody.status).toBe("completed");
    expect(getBody.bookmarked).toBe(true);
  });

  it("assigns strictly user role on /api/auth/register and blocks local-dev in production", async () => {
    const res = await registerHandler(
      new Request("http://localhost/api/auth/register", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          mode: "local-dev",
          displayName: "New Learner",
          email: "new.learner@example.com",
          role: "admin",
        }),
      }),
    );
    expect(res.status).toBe(201);
    const body = (await res.json()) as {
      user: { role: string; email: string };
    };
    expect(body.user.role).toBe("user");
    expect(body.user.email).toBe("new.learner@example.com");

    vi.stubEnv("NODE_ENV", "production");
    const prodRes = await registerHandler(
      new Request("http://localhost/api/auth/register", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          mode: "local-dev",
          displayName: "Prod Blocked",
          email: "blocked@example.com",
        }),
      }),
    );
    expect(prodRes.status).toBe(403);
  });
});
