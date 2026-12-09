import { expect, test } from "@playwright/test";

test.describe("Learner auth, progress tracking, bookmarks, and dashboard", () => {
  test("redirects unauthenticated dashboard visitors to login cleanly", async ({
    page,
  }) => {
    await page.goto("/en/dashboard");
    await page.waitForURL("**/en/login?next=%2Fen%2Fdashboard");
    await expect(
      page.getByRole("heading", { name: "Sign in to BloomStack" }),
    ).toBeVisible();
  });

  test("registers a learner, completes and bookmarks a lesson, verifies dashboard, and removes bookmark", async ({
    page,
  }) => {
    const uniqueEmail = `e2e.learner.${Date.now()}@example.com`;
    await page.goto("/en/register");

    await expect(
      page.getByRole("heading", { name: "Create your learner account" }),
    ).toBeVisible();

    const nameInput = page.locator('[name="displayName"] input, input[name="displayName"]').first();
    const emailInput = page.locator('[name="email"] input, input[name="email"]').first();
    await nameInput.fill("E2E Learner");
    await emailInput.fill(uniqueEmail);

    await page.getByRole("button", { name: "Create account" }).click();
    await page.waitForURL("**/en/dashboard");

    await expect(
      page.getByRole("heading", { name: "Your learning progress" }),
    ).toBeVisible();
    await expect(page.getByTestId("dashboard-completed-count")).toHaveText("0");
    await expect(page.getByText("No completed lessons yet")).toBeVisible();
    await expect(page.getByText("No bookmarks saved")).toBeVisible();

    // Jump straight from Dashboard's Continue learning CTA into the first lesson
    await page.getByRole("link", { name: "Start with first lesson" }).click();
    await page.waitForURL("**/en/learn/**");

    const lessonTitle = (await page.locator("article header h1").textContent())?.trim() ?? "";
    expect(lessonTitle.length).toBeGreaterThan(2);

    const progressControls = page.getByTestId("lesson-progress-controls");
    await expect(progressControls).toBeVisible();

    // Reading bar starts below breadcrumbs without overlapping them, sticks beneath
    // the header while scrolling, increases monotonically, does not drop on scroll up,
    // and caps at 80% before quiz is passed
    const progressBar = page.getByTestId("lesson-reading-progress");
    const breadcrumb = page.getByRole("navigation", { name: "Breadcrumb" }).first();
    const initialBarBox = await progressBar.boundingBox();
    const breadcrumbBox = await breadcrumb.boundingBox();
    expect(initialBarBox).not.toBeNull();
    expect(breadcrumbBox).not.toBeNull();
    expect(initialBarBox!.y).toBeGreaterThanOrEqual(
      breadcrumbBox!.y + breadcrumbBox!.height - 1,
    );
    const markCompleteBtn = progressControls.getByRole("button", {
      name: "Mark as completed",
    });
    await expect(markCompleteBtn).toHaveAttribute("disabled", "");

    // Scroll down partway and confirm progress increases while bar sticks under header
    await page.evaluate(() => window.scrollTo(0, 600));
    await expect
      .poll(async () => {
        const text = await page
          .getByTestId("lesson-reading-progress-percent")
          .textContent();
        return Number.parseInt(text ?? "0", 10);
      })
      .toBeGreaterThan(0);
    const midPercent = Number.parseInt(
      (await page
        .getByTestId("lesson-reading-progress-percent")
        .textContent()) ?? "0",
      10,
    );
    expect(midPercent).toBeLessThanOrEqual(80);
    const scrolledBarBox = await progressBar.boundingBox();
    expect(scrolledBarBox).not.toBeNull();
    expect(scrolledBarBox!.y).toBeGreaterThanOrEqual(64);
    expect(scrolledBarBox!.y).toBeLessThanOrEqual(84);

    // Scroll back up: monotonic reading progress must NOT decrease
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(150);
    const afterScrollUpPercent = Number.parseInt(
      (await page
        .getByTestId("lesson-reading-progress-percent")
        .textContent()) ?? "0",
      10,
    );
    expect(afterScrollUpPercent).toBeGreaterThanOrEqual(midPercent);

    // Scroll to the quiz section at the bottom: still capped at 80% until quiz passed
    const quizSection = page.getByTestId("lesson-quiz-section");
    await quizSection.scrollIntoViewIfNeeded();
    await expect(
      page.getByTestId("lesson-reading-progress-percent"),
    ).toHaveText("80%");

    // Answer quiz correctly -> progress bar reaches 100% and Mark as completed enables
    const quizOptions = quizSection.locator('[role="radiogroup"]');
    await quizSection.getByLabel("Exactly one visible <main>").check();
    await quizSection.getByLabel("<nav>").check();
    expect(await quizOptions.count()).toBe(2);
    await quizSection.getByRole("button", { name: "Submit quiz" }).click();
    await expect(page.getByTestId("lesson-quiz-result-badge")).toContainText(
      "Passed",
    );
    await expect(
      page.getByTestId("lesson-reading-progress-percent"),
    ).toHaveText("100%");

    // Mark completed and bookmark
    await markCompleteBtn.click();
    await expect(page.getByTestId("lesson-status-badge")).toHaveText(/Completed/i);
    await expect(page.getByTestId("lesson-reading-progress-percent")).toHaveText(
      "100%",
    );

    await progressControls.getByRole("button", { name: "Bookmark" }).click();
    await expect(
      progressControls.getByRole("button", { name: "Bookmarked" }),
    ).toBeVisible();

    // Verify /en/learn shows accurate Completed status and progress bar, and returning
    // to the lesson immediately shows Completed + 100% without waiting on a slow re-fetch
    const lessonUrl = page.url();
    await page.goto("/en/learn");
    await expect(page.getByTestId("track-progress-summary").first()).toContainText(
      "1",
    );
    await expect(
      page.locator('[data-testid^="lesson-card-status-"]').first(),
    ).toHaveText("Completed");

    await page.goto(lessonUrl);
    await expect(page.getByTestId("lesson-status-badge")).toHaveText(/Completed/i);
    await expect(page.getByTestId("lesson-reading-progress-percent")).toHaveText(
      "100%",
    );

    // Return to Dashboard via header control and confirm loading skeleton mounts at most once
    await page.evaluate(() => {
      const state = window as unknown as { __dashLoadMounts: number };
      state.__dashLoadMounts = 0;
      let wasPresent = false;
      const observer = new MutationObserver(() => {
        const present = Boolean(
          document.querySelector('[data-testid="page-loading-dashboard"]'),
        );
        if (present && !wasPresent) {
          state.__dashLoadMounts += 1;
        }
        wasPresent = present;
      });
      observer.observe(document.body, { childList: true, subtree: true });
    });
    await page.getByTestId("header-account-link").click();
    await page.waitForURL("**/en/dashboard");

    await expect(page.getByTestId("dashboard-completed-count")).toHaveText("1");
    const dashLoadMounts = await page.evaluate(
      () => (window as unknown as { __dashLoadMounts: number }).__dashLoadMounts,
    );
    expect(dashLoadMounts).toBeLessThanOrEqual(1);
    await expect(page.getByTestId("dashboard-journey-list")).toContainText(
      lessonTitle,
    );
    await expect(page.getByTestId("dashboard-bookmarks-list")).toContainText(
      lessonTitle,
    );

    // Verify Indonesian locale parity on the same signed-in dashboard
    await page.goto("/id/dashboard");
    await expect(
      page.getByRole("heading", { name: "Progres belajarmu" }),
    ).toBeVisible();
    await expect(page.getByTestId("dashboard-completed-count")).toHaveText("1");

    // Return to English dashboard and remove bookmark
    await page.goto("/en/dashboard");
    await page
      .getByTestId("dashboard-bookmarks-list")
      .getByRole("button", { name: `Remove: ${lessonTitle}` })
      .click();
    await expect(page.getByText("No bookmarks saved")).toBeVisible();

    // Mobile 390x844 overflow check on Dashboard + Header
    await page.setViewportSize({ width: 390, height: 844 });
    const hasMobileOverflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth >
        document.documentElement.clientWidth + 1,
    );
    expect(hasMobileOverflow).toBe(false);

    // Sign out cleanly
    await page.getByRole("button", { name: "Sign out" }).click();
    await page.waitForURL("**/en");
    await expect(page.getByTestId("header-account-link")).toHaveAttribute(
      "href",
      "/en/login",
    );
  });

  test("signs in as local learner persona via /en/login", async ({ page }) => {
    await page.goto("/en/login");
    await expect(
      page.getByRole("heading", { name: "Sign in to BloomStack" }),
    ).toBeVisible();

    await page.getByRole("button", { name: "Sign in" }).click();
    await page.waitForURL("**/en/dashboard");

    await expect(
      page.getByRole("heading", { name: "Your learning progress" }),
    ).toBeVisible();
  });

  test("completes a lesson quiz, saves a code snippet, reopens it in playground, and deletes it", async ({
    page,
  }) => {
    const uniqueEmail = `e2e.phase5.${Date.now()}@example.com`;
    await page.goto("/en/register");

    await page
      .locator('[name="displayName"] input, input[name="displayName"]')
      .first()
      .fill("Quiz Snippet Learner");
    await page
      .locator('[name="email"] input, input[name="email"]')
      .first()
      .fill(uniqueEmail);
    await page.getByRole("button", { name: "Create account" }).click();
    await page.waitForURL("**/en/dashboard");

    await page.goto("/en/learn/html/html-semantic-landmarks");
    const quizSection = page.getByTestId("lesson-quiz-section");
    await expect(quizSection).toBeVisible();

    await quizSection.getByLabel("Exactly one visible <main>").check();
    await quizSection.getByLabel("<nav>").check();
    await quizSection.getByRole("button", { name: "Submit quiz" }).click();

    await expect(page.getByTestId("lesson-quiz-result-badge")).toContainText(
      "Score: 2/2",
    );
    await expect(page.getByTestId("lesson-quiz-result-badge")).toContainText(
      "Passed",
    );

    await page
      .getByTestId("lesson-progress-controls")
      .getByRole("button", { name: "Mark as completed" })
      .click();
    await expect(page.getByTestId("lesson-status-badge")).toHaveText(
      /Completed/i,
    );

    // Save snippet directly from InlinePlayground on lesson page via Enter key
    await page.getByRole("button", { name: "Save snippet" }).first().click();
    const titleInput = page
      .locator('[name="snippetTitle"] input, input[name="snippetTitle"]')
      .first();
    await titleInput.fill("Semantic Layout Draft");
    await titleInput.press("Enter");
    await expect(
      page.getByText("Code snippet saved to your dashboard."),
    ).toBeVisible();

    await page.goto("/en/dashboard");
    await expect(page.getByTestId("dashboard-quizzes-passed-count")).toHaveText(
      "1",
    );
    await expect(page.getByTestId("dashboard-journey-list")).toContainText(
      "Quiz: 2/2",
    );
    await expect(page.getByTestId("dashboard-chart-readout")).toContainText(
      "1 completed lessons",
    );
    await expect(
      page.getByRole("img", { name: /Continuous learning progress/i }),
    ).toBeVisible();

    // Hovering today's data point on the horizontally scrollable progress line chart
    // opens the interactive M3 tooltip and supports left/right history scrolling
    const chartScroll = page.getByTestId("dashboard-chart-scroll");
    await expect(chartScroll).toBeVisible();
    const initialScrollLeft = await chartScroll.evaluate((el) => el.scrollLeft);
    expect(initialScrollLeft).toBeGreaterThan(0);

    const lastChartPoint = page.locator('[data-last-point="true"]');
    await lastChartPoint.hover();
    await expect(page.getByTestId("dashboard-chart-tooltip")).toBeVisible();
    await expect(page.getByTestId("dashboard-chart-tooltip")).toContainText(
      "Completed lessons",
    );
    await expect(page.getByTestId("dashboard-chart-tooltip")).toContainText(
      "+1 on this day",
    );

    await page.getByTestId("dashboard-chart-scroll-left").click();
    await expect
      .poll(async () => chartScroll.evaluate((el) => el.scrollLeft))
      .toBeLessThan(initialScrollLeft);

    const dashboardMotionCount = await page.evaluate(
      () =>
        document.querySelectorAll(".reveal-element").length > 0 &&
        document.querySelectorAll(".blur-text").length > 0,
    );
    expect(dashboardMotionCount).toBe(true);

    const snippetsList = page.getByTestId("dashboard-snippets-list");
    await expect(snippetsList).toContainText("Semantic Layout Draft");

    await snippetsList.getByRole("link", { name: "Open in playground" }).click();
    await page.waitForURL("**/en/playground?snippet=*");
    await expect(
      page.getByRole("heading", { name: /Playground/i }),
    ).toBeVisible();

    // Verify Save snippet dialog opens centered in viewport (not trapped top-left by ScrollReveal)
    await page.getByRole("button", { name: "Save snippet" }).click();
    const modalTitleInput = page
      .locator('[name="snippetTitle"] input, input[name="snippetTitle"]')
      .first();
    await expect(modalTitleInput).toBeVisible();
    const dialogBox = await modalTitleInput.boundingBox();
    expect(dialogBox).not.toBeNull();
    expect(dialogBox!.x).toBeGreaterThan(200);
    expect(dialogBox!.y).toBeGreaterThan(80);
    await page.getByRole("button", { name: "Cancel" }).click();

    await page.goto("/en/dashboard");
    await page
      .getByTestId("dashboard-snippets-list")
      .getByRole("button", { name: "Delete: Semantic Layout Draft" })
      .click();
    await expect(page.getByText("No saved snippets yet")).toBeVisible();
  });
});
