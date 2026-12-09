import { expect, test, type Page } from "@playwright/test";

async function signInAsPersona(
  page: Page,
  role: "guest" | "user" | "editor" | "reviewer" | "admin" | "super_admin",
) {
  const res = await page.context().request.post("/api/auth/login", {
    data: { mode: "local-dev", role },
  });
  expect(res.ok()).toBe(true);
}

async function signOut(page: Page) {
  const res = await page.context().request.post("/api/auth/logout");
  expect(res.ok()).toBe(true);
}

async function fillM3Field(page: Page, label: string, value: string) {
  const field = page.getByRole("textbox", { name: label, exact: true }).first();
  await field.waitFor({ state: "visible" });
  await field.fill(value);
}

test.describe("Admin security guardrails and end-to-end editorial lifecycle", () => {
  test("blocks unauthenticated and user-role admin access and renders admin login UI", async ({
    page,
  }) => {
    await signOut(page);
    await page.goto("/en/admin");
    await expect(page).toHaveURL(/\/en\/admin\/login/);
    await expect(
      page.getByRole("heading", { name: "BloomStack Editorial Sign-In" }),
    ).toBeVisible();

    // Non-editorial authenticated `user` gets denied cleanly
    await signInAsPersona(page, "user");
    await page.goto("/en/admin");
    await expect(
      page.getByRole("heading", { name: "Insufficient editorial permissions" }),
    ).toBeVisible();

    // Sign in through the actual login form UI (default persona: admin)
    await signOut(page);
    await page.goto("/en/admin/login");
    await page.locator("md-filled-button").first().waitFor({ state: "visible" });
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page).toHaveURL(/\/en\/admin$/);
    await expect(
      page.getByRole("heading", { name: "Editorial & Translation Queue" }),
    ).toBeVisible();

    // Navigate from Public Site -> Admin Panel via shortcut and verify sidebar navigation marks
    await page.goto("/en");
    await page.getByTestId("header-admin-link").click();
    await page.waitForURL("**/en/admin");
    await expect(
      page.getByRole("heading", { name: "Editorial & Translation Queue" }),
    ).toBeVisible();
    const queueActive = page.locator('aside [data-active="true"]');
    await expect(queueActive).toHaveCount(1);
    await expect(queueActive.first()).toContainText("Editorial Queue");

    await page.locator("aside").getByText("New Lesson").click();
    await page.waitForURL("**/en/admin/lessons/new");
    await expect(
      page.getByRole("heading", { name: "Create Lesson Draft" }),
    ).toBeVisible();
    const newLessonActive = page.locator('aside [data-active="true"]');
    await expect(newLessonActive).toHaveCount(1);
    await expect(newLessonActive.first()).toContainText("New Lesson");
  });

  test("completes full draft -> review -> changes -> resubmit -> publish -> public search -> archive -> hidden + audit flow", async ({
    page,
  }) => {
    const suffix = Date.now();
    const slug = `e2e-meter-${suffix}`;
    const initialTitle = `E2E Meter Element ${suffix}`;
    const updatedTitle = `E2E Accessible Meter ${suffix}`;

    // 1. Editor creates a new lesson draft and verifies ONLY "New Lesson" nav item is marked active
    await signInAsPersona(page, "editor");
    await page.goto("/en/admin/lessons/new");
    await page
      .locator("md-outlined-text-field")
      .first()
      .waitFor({ state: "visible" });

    const activeNavItemsOnNew = page.locator('aside [data-active="true"]');
    await expect(activeNavItemsOnNew).toHaveCount(1);
    await expect(activeNavItemsOnNew.first()).toContainText("New Lesson");

    await fillM3Field(page, "URL Slug", slug);
    await fillM3Field(page, "Title", initialTitle);
    await fillM3Field(
      page,
      "Summary",
      "Measure known scalar ranges with the HTML meter element.",
    );
    await fillM3Field(
      page,
      "Lesson MDX Content (allow-listed components only)",
      "## Measuring Ranges\n\nUse `<meter min=\"0\" max=\"100\" value=\"75\">75%</meter>` cleanly.",
    );
    await fillM3Field(
      page,
      "Expected output",
      "Visual progress meter representing 75 percent.",
    );
    await fillM3Field(page, "Revision note", "Initial E2E draft");

    await page.getByRole("button", { name: "Create Draft" }).click();
    await page.waitForURL(/\/en\/admin\/lessons\/(?!new$)[^/]+$/);
    const editorUrl = page.url();
    const lessonId = editorUrl.split("/").pop() ?? "";
    expect(lessonId).toBeTruthy();

    await expect(
      page.getByRole("heading", { name: new RegExp(slug) }),
    ).toBeVisible();

    const activeNavItemsOnEdit = page.locator('aside [data-active="true"]');
    await expect(activeNavItemsOnEdit).toHaveCount(1);
    await expect(activeNavItemsOnEdit.first()).toContainText("Editorial Queue");

    // Editor submits draft for review
    await page.getByRole("button", { name: "Submit for Review" }).click();
    await expect(
      page.getByRole("button", { name: "Submit for Review" }),
    ).toHaveCount(0);

    // 2. Reviewer requests changes
    await signInAsPersona(page, "reviewer");
    await page.goto(editorUrl);
    await page.locator("md-filled-button").first().waitFor({ state: "visible" });
    await page.getByRole("button", { name: "Request Changes" }).click();
    await expect(
      page.getByRole("button", { name: "Request Changes" }),
    ).toHaveCount(0);

    // 3. Editor revises and resubmits (verifying v2 revision history)
    await signInAsPersona(page, "editor");
    await page.goto(editorUrl);
    await page
      .locator("md-outlined-text-field")
      .first()
      .waitFor({ state: "visible" });
    await fillM3Field(page, "Title", updatedTitle);
    await fillM3Field(page, "Revision note", "Clarified title per review");
    await page.getByRole("button", { name: "Save Draft & Revision" }).click();
    await expect(page.getByText(`v2 · ${updatedTitle}`)).toBeVisible();
    await expect(page.getByText("Clarified title per review")).toBeVisible();

    await page.getByRole("button", { name: "Submit for Review" }).click();
    await expect(
      page.getByRole("button", { name: "Submit for Review" }),
    ).toHaveCount(0);

    // 4. Admin publishes the reviewed translation
    await signInAsPersona(page, "admin");
    await page.goto(editorUrl);
    await page.locator("md-filled-button").first().waitFor({ state: "visible" });
    await page.getByRole("button", { name: "Publish" }).click();
    await expect(page.getByRole("button", { name: "Publish" })).toHaveCount(0);

    // 5. Guest confirms lesson appears in public search and is readable
    await signOut(page);
    await page.goto(`/en/search?q=${encodeURIComponent(slug)}`);
    await expect(
      page.getByRole("heading", { name: updatedTitle }),
    ).toBeVisible();
    await page.getByRole("link", { name: "Read lesson" }).first().click();
    await expect(page).toHaveURL(new RegExp(`/en/learn/html/${slug}$`));
    await expect(page.getByRole("heading", { name: updatedTitle })).toBeVisible();

    // 6. Admin archives the lesson from Editorial Queue + confirms M3Dialog
    await signInAsPersona(page, "admin");
    await page.goto("/en/admin");
    await page.locator("md-outlined-card").first().waitFor({ state: "visible" });
    const rowCard = page
      .locator("md-outlined-card")
      .filter({ hasText: slug })
      .first();
    await rowCard.getByRole("button", { name: "Archive" }).click();
    await page.getByRole("button", { name: "Confirm" }).click();
    await expect(page.locator("text=Workflow status updated.")).toBeVisible();

    // 7. Guest confirms archived lesson disappears from public search & lesson route returns 404
    await signOut(page);
    await page.goto(`/en/search?q=${encodeURIComponent(slug)}`);
    await expect(
      page.getByRole("heading", { name: "No published results found" }),
    ).toBeVisible();

    const archivedResponse = await page.goto(`/en/learn/html/${slug}`);
    expect(archivedResponse?.status()).toBe(404);

    // 8. Admin audit log contains lifecycle trail
    await signInAsPersona(page, "admin");
    await page.goto("/en/admin/audit");
    await expect(
      page.getByText("lesson_translation.status_changed").first(),
    ).toBeVisible();
  });
});
