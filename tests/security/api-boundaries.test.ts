import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { POST as saveCodeExample } from "@/app/api/admin/code-examples/route";
import { POST as createLesson } from "@/app/api/admin/lessons/route";
import { POST as previewMdx } from "@/app/api/admin/mdx-preview/route";
import { POST as upsertPath } from "@/app/api/admin/paths/route";
import { POST as assignRole } from "@/app/api/admin/roles/route";
import { POST as transitionTranslation } from "@/app/api/admin/translations/[translationId]/transition/route";
import { POST as saveTranslation } from "@/app/api/admin/translations/route";
import { getContentRepository } from "@/db/repositories";
import { createLocalDevSessionToken } from "@/lib/auth/local-dev-token";
import { SESSION_COOKIE_NAME } from "@/lib/auth/types";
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
      // No-op in route unit test harness
    },
  })),
}));

function setSessionRole(role: Role | null) {
  if (!role) {
    activeCookieValue = undefined;
    return;
  }
  activeCookieValue = createLocalDevSessionToken({
    id: `test-${role}`,
    email: `${role}@bloomstack.local`,
    displayName: `Test ${role}`,
    role,
  });
}

function jsonRequest(url: string, body: unknown): Request {
  return new Request(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

describe("Admin API HTTP RBAC & validation negative security tests (Task 14)", () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    vi.stubEnv("NODE_ENV", "test");
    vi.stubEnv("CONTENT_SOURCE", "seed");
    vi.stubEnv("AUTH_MODE", "local-dev");
    vi.stubEnv("LOCAL_DEV_SESSION_SECRET", "test-api-security-secret-012345");
    activeCookieValue = undefined;
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    process.env = { ...originalEnv };
    activeCookieValue = undefined;
  });

  it("rejects unauthenticated and tampered requests with HTTP 401 across all admin endpoints", async () => {
    setSessionRole(null);

    const endpoints: Array<() => Promise<Response>> = [
      () =>
        createLesson(
          jsonRequest("http://localhost/api/admin/lessons", {
            technologyId: "tech-html",
            categoryId: "cat-html-basics",
            slug: "unauth-lesson",
            difficulty: "beginner",
            estimatedMinutes: 5,
            locale: "en",
            title: "Unauth",
            summary: "Unauth",
            mdxBody: "Body",
            expectedOutput: "Out",
          }),
        ),
      () =>
        saveTranslation(
          jsonRequest("http://localhost/api/admin/translations", {
            translationId: "tr-css-flexbox-id",
            title: "T",
            summary: "S",
            mdxBody: "M",
            expectedOutput: "O",
          }),
        ),
      () =>
        saveCodeExample(
          jsonRequest("http://localhost/api/admin/code-examples", {
            lessonTranslationId: "tr-css-flexbox-id",
            title: "Ex",
            html: "<p>Hi</p>",
            css: "",
            js: "",
          }),
        ),
      () =>
        upsertPath(
          jsonRequest("http://localhost/api/admin/paths", {
            slug: "sec-path",
            locale: "en",
            status: "draft",
            title: "Path",
            description: "Desc",
            estimatedMinutes: 10,
            lessonIds: ["lesson-html-landmarks"],
          }),
        ),
      () =>
        previewMdx(
          jsonRequest("http://localhost/api/admin/mdx-preview", {
            mdxBody: "# Hello",
          }),
        ),
      () =>
        assignRole(
          jsonRequest("http://localhost/api/admin/roles", {
            targetUserId: "user-1",
            role: "editor",
          }),
        ),
      () =>
        transitionTranslation(
          jsonRequest(
            "http://localhost/api/admin/translations/tr-css-grid-en/transition",
            { toStatus: "published" },
          ),
          { params: Promise.resolve({ translationId: "tr-css-grid-en" }) },
        ),
    ];

    for (const invoke of endpoints) {
      const res = await invoke();
      expect(res.status).toBe(401);
    }

    // Tampered token signature must also return 401
    setSessionRole("super_admin");
    activeCookieValue = `${activeCookieValue}tampered`;
    const tamperedRes = await assignRole(
      jsonRequest("http://localhost/api/admin/roles", {
        targetUserId: "user-1",
        role: "admin",
      }),
    );
    expect(tamperedRes.status).toBe(401);
  });

  it("enforces least-privilege 403 boundaries for user, editor, reviewer, and admin roles", async () => {
    // 1. Authenticated learner (`user`) receives 403 on all admin routes
    setSessionRole("user");
    expect(
      (
        await previewMdx(
          jsonRequest("http://localhost/api/admin/mdx-preview", {
            mdxBody: "## Test",
          }),
        )
      ).status,
    ).toBe(403);
    expect(
      (
        await createLesson(
          jsonRequest("http://localhost/api/admin/lessons", {
            technologyId: "tech-html",
            categoryId: "cat-html-basics",
            slug: "user-blocked-lesson",
            difficulty: "beginner",
            estimatedMinutes: 5,
            locale: "en",
            title: "Blocked",
            summary: "Blocked",
            mdxBody: "Body",
            expectedOutput: "Out",
          }),
        )
      ).status,
    ).toBe(403);

    // 2. Editor cannot publish, archive, publish paths, request review changes, or manage roles
    setSessionRole("editor");
    expect(
      (
        await transitionTranslation(
          jsonRequest(
            "http://localhost/api/admin/translations/tr-css-grid-en/transition",
            { toStatus: "published" },
          ),
          { params: Promise.resolve({ translationId: "tr-css-grid-en" }) },
        )
      ).status,
    ).toBe(403);
    expect(
      (
        await transitionTranslation(
          jsonRequest(
            "http://localhost/api/admin/translations/tr-css-grid-en/transition",
            { toStatus: "archived" },
          ),
          { params: Promise.resolve({ translationId: "tr-css-grid-en" }) },
        )
      ).status,
    ).toBe(403);
    expect(
      (
        await upsertPath(
          jsonRequest("http://localhost/api/admin/paths", {
            slug: "editor-publish-blocked",
            locale: "en",
            status: "published",
            title: "Blocked",
            description: "Blocked",
            estimatedMinutes: 15,
            lessonIds: ["lesson-html-landmarks"],
          }),
        )
      ).status,
    ).toBe(403);
    expect(
      (
        await assignRole(
          jsonRequest("http://localhost/api/admin/roles", {
            targetUserId: "user-1",
            role: "admin",
          }),
        )
      ).status,
    ).toBe(403);

    // 3. Reviewer cannot author drafts, save examples, publish, or manage roles
    setSessionRole("reviewer");
    expect(
      (
        await saveTranslation(
          jsonRequest("http://localhost/api/admin/translations", {
            translationId: "tr-css-flexbox-id",
            title: "Hacked",
            summary: "Hacked",
            mdxBody: "Hacked",
            expectedOutput: "Hacked",
          }),
        )
      ).status,
    ).toBe(403);
    expect(
      (
        await saveCodeExample(
          jsonRequest("http://localhost/api/admin/code-examples", {
            lessonTranslationId: "tr-css-flexbox-id",
            title: "Hacked",
            html: "<p>X</p>",
            css: "",
            js: "",
          }),
        )
      ).status,
    ).toBe(403);
    expect(
      (
        await transitionTranslation(
          jsonRequest(
            "http://localhost/api/admin/translations/tr-css-grid-en/transition",
            { toStatus: "published" },
          ),
          { params: Promise.resolve({ translationId: "tr-css-grid-en" }) },
        )
      ).status,
    ).toBe(403);

    // 4. Admin can publish, but still receives 403 on super_admin role management
    setSessionRole("admin");
    expect(
      (
        await assignRole(
          jsonRequest("http://localhost/api/admin/roles", {
            targetUserId: "user-2",
            role: "admin",
          }),
        )
      ).status,
    ).toBe(403);

    // 5. Super admin succeeds on role assignment and writes an audit entry
    setSessionRole("super_admin");
    const roleRes = await assignRole(
      jsonRequest("http://localhost/api/admin/roles", {
        targetUserId: "user-security-audit",
        role: "reviewer",
      }),
    );
    expect(roleRes.status).toBe(200);

    const logs = await getContentRepository().listAuditLogs("super_admin");
    expect(
      logs.some(
        (log) =>
          log.action === "user.role_assigned" &&
          log.entityId === "user-security-audit",
      ),
    ).toBe(true);
  });

  it("blocks hostile MDX payloads with 400 and invalid state skips with 409", async () => {
    setSessionRole("editor");

    const scriptRes = await createLesson(
      jsonRequest("http://localhost/api/admin/lessons", {
        technologyId: "tech-js",
        categoryId: "cat-js-dom",
        slug: "hostile-script-test",
        difficulty: "beginner",
        estimatedMinutes: 5,
        locale: "en",
        title: "Hostile",
        summary: "Hostile",
        mdxBody: 'Hello\n\n<script>alert("xss")</script>',
        expectedOutput: "Blocked",
      }),
    );
    expect(scriptRes.status).toBe(400);

    const importRes = await saveTranslation(
      jsonRequest("http://localhost/api/admin/translations", {
        translationId: "tr-css-flexbox-id",
        title: "Unsafe Import",
        summary: "Unsafe",
        mdxBody: 'import secret from "node:fs";\n\nHi',
        expectedOutput: "Blocked",
      }),
    );
    expect(importRes.status).toBe(400);

    // Create a clean draft and confirm skipping in_review on publish fails with 409
    const createdRes = await createLesson(
      jsonRequest("http://localhost/api/admin/lessons", {
        technologyId: "tech-html",
        categoryId: "cat-html-basics",
        slug: "boundary-workflow-check",
        difficulty: "beginner",
        estimatedMinutes: 6,
        locale: "en",
        title: "Workflow Check",
        summary: "Ensures draft cannot skip review directly to published.",
        mdxBody: "## Clean Heading\n\nValid paragraph.",
        expectedOutput: "Clean output",
      }),
    );
    expect(createdRes.status).toBe(201);
    const createdBody = (await createdRes.json()) as {
      translation: { id: string };
    };

    setSessionRole("admin");
    const skipRes = await transitionTranslation(
      jsonRequest(
        `http://localhost/api/admin/translations/${createdBody.translation.id}/transition`,
        { toStatus: "published" },
      ),
      {
        params: Promise.resolve({
          translationId: createdBody.translation.id,
        }),
      },
    );
    expect(skipRes.status).toBe(409);
  });
});
