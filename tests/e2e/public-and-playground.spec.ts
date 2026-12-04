import { expect, test } from "@playwright/test";

test.describe("Public learning journey, playground sandbox, theme & responsiveness", () => {
  test("navigates locale switch, missing translation fallback, lesson reader, and search without sign-in", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(page).toHaveURL(/\/en$/);
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    // Launch intro renders cleanly on visit without blocking interaction
    await expect(page.getByTestId("app-launch-intro")).toBeAttached();
    await expect(
      page.getByRole("heading", { name: "Learn the web clearly, step by step" }),
    ).toBeVisible();

    // Switch language to Indonesian via header control
    await page
      .getByRole("link", { name: /Switch language: Indonesia/i })
      .click();
    await expect(page).toHaveURL(/\/id$/);
    await expect(page.locator("html")).toHaveAttribute("lang", "id");

    // Partial translation must show an explicit localized notice (no English leakage)
    await page.goto("/id/learn/css/css-flexbox-layout");
    await expect(
      page.getByRole("heading", {
        name: "Terjemahan bahasa Indonesia belum diterbitkan",
      }),
    ).toBeVisible();
    await expect(page.locator("text=Flexible Layouts with Flexbox")).toHaveCount(0);

    // Follow link to available published EN translation
    await page
      .getByRole("link", { name: /Baca versi terbit dalam bahasa English/i })
      .click();
    await expect(page).toHaveURL(/\/en\/learn\/css\/css-flexbox-layout/);
    await expect(
      page.getByRole("heading", { name: "Flexible Layouts with Flexbox" }),
    ).toBeVisible();
    await expect(page.getByTestId("lesson-reading-progress")).toBeVisible();

    // Public search from Home submits via keyboard Enter key
    await page.goto("/en");
    await page
      .locator("md-outlined-text-field")
      .first()
      .waitFor({ state: "visible" });
    await page.locator("md-filled-button").first().waitFor({ state: "visible" });
    const searchInput = page
      .getByRole("searchbox", { name: "Search" })
      .or(page.getByRole("textbox", { name: "Search" }))
      .first();
    await searchInput.fill("event");
    await searchInput.press("Enter");

    await expect(page).toHaveURL(/\/en\/search\?q=event/);
    await expect(
      page.getByRole("heading", {
        name: /Handling User Events with addEventListener/i,
      }),
    ).toBeVisible();

    await page.goto("/en/search?q=css-grid-basics");
    await expect(
      page.getByRole("heading", { name: "No published results found" }),
    ).toBeVisible();

    // Short pages still anchor the footer at the bottom of the surface container
    await page.setViewportSize({ width: 1280, height: 800 });
    const searchFooterBox = await page.locator("footer").boundingBox();
    expect(searchFooterBox).not.toBeNull();
    expect((searchFooterBox?.y ?? 0) + (searchFooterBox?.height ?? 0)).toBeGreaterThanOrEqual(750);
  });

  test("executes inline and standalone playground code inside isolated null-origin iframe", async ({
    page,
  }) => {
    // Inline playground on JS events lesson
    await page.goto("/en/learn/javascript/js-event-listeners");
    await page.locator("md-filled-button").first().waitFor({ state: "visible" });

    const runButton = page.getByRole("button", { name: "Run" }).first();
    await runButton.click();

    const frameEl = page.locator('iframe[title="Sandboxed preview"]');
    await expect(frameEl).toBeVisible();
    const sandboxAttr = await frameEl.getAttribute("sandbox");
    expect(sandboxAttr).toBe("allow-scripts");
    expect(sandboxAttr).not.toContain("allow-same-origin");

    const sandboxFrame = page.frameLocator('iframe[title="Sandboxed preview"]');
    const counterBtn = sandboxFrame.locator("#inc");
    await expect(counterBtn).toHaveText("Count: 0");
    await counterBtn.click();
    await expect(counterBtn).toHaveText("Count: 1");

    // Reset restores placeholder preview
    await page.getByRole("button", { name: "Reset" }).first().click();
    await expect(frameEl).toHaveCount(0);

    // Standalone workspace isolates cookies and parent DOM access
    await page.goto("/en/playground?lesson=js-event-listeners");
    await page.locator("md-filled-button").first().waitFor({ state: "visible" });
    await page.evaluate(() => {
      document.cookie = "bloom_host_probe=secret_cookie; path=/";
    });
    await page.getByRole("button", { name: "Run" }).click();

    const workspaceFrameEl = page.locator('iframe[title="Sandboxed preview"]');
    await expect(workspaceFrameEl).toBeVisible();
    const workspaceFrame = page.frameLocator('iframe[title="Sandboxed preview"]');
    await expect(workspaceFrame.locator("#inc")).toHaveText("Count: 0");

    const isolation = await workspaceFrame.locator("body").evaluate(() => {
      let parentBlocked = false;
      try {
        void window.top?.document.cookie;
      } catch {
        parentBlocked = true;
      }
      let cookieBlockedOrEmpty = false;
      try {
        cookieBlockedOrEmpty = !document.cookie.includes("bloom_host_probe");
      } catch {
        cookieBlockedOrEmpty = true;
      }
      return {
        originIsNull: window.origin === "null",
        parentBlocked,
        cookieBlockedOrEmpty,
      };
    });

    expect(isolation.originIsNull).toBe(true);
    expect(isolation.parentBlocked).toBe(true);
    expect(isolation.cookieBlockedOrEmpty).toBe(true);
  });

  test("persists light/dark theme, supports reduced motion, fits mobile/tablet/desktop, and exposes skip link on Tab", async ({
    page,
  }) => {
    await page.goto("/en");
    await page.locator("md-filled-button").first().waitFor({ state: "visible" });
    await page
      .locator("md-filled-tonal-button")
      .first()
      .waitFor({ state: "visible" });
    await expect(
      page.locator("md-outlined-button").first(),
    ).toBeVisible();

    // Below-the-fold #blur-reveal waits unrevealed at initial scroll y=0
    const blurReveal = page.locator("#blur-reveal");
    await expect(blurReveal).toBeAttached();
    await expect(blurReveal).not.toHaveClass(/\bis-revealed\b/);

    // Ensure Tailwind Preflight never strips @material/web button host padding or clips labels
    const buttonAudit = await page.evaluate(() => {
      const buttons = Array.from(
        document.querySelectorAll(
          "md-filled-button, md-filled-tonal-button, md-outlined-button, md-text-button, md-elevated-button",
        ),
      );
      return buttons
        .filter((el) => (el as HTMLElement).offsetParent !== null)
        .map((el) => {
          const cs = getComputedStyle(el);
          const labelEl = el.shadowRoot?.querySelector(".label") as
            | HTMLElement
            | null;
          return {
            text: el.textContent?.trim() ?? "",
            padStart: Number.parseFloat(cs.paddingInlineStart) || 0,
            padEnd: Number.parseFloat(cs.paddingInlineEnd) || 0,
            labelClipped: labelEl
              ? labelEl.scrollWidth > labelEl.clientWidth + 1
              : false,
          };
        });
    });
    expect(buttonAudit.length).toBeGreaterThan(3);
    for (const button of buttonAudit) {
      expect(
        button.padStart,
        `button "${button.text}" padStart`,
      ).toBeGreaterThanOrEqual(12);
      expect(
        button.padEnd,
        `button "${button.text}" padEnd`,
      ).toBeGreaterThanOrEqual(12);
      expect(button.labelClipped, `button "${button.text}" clipped`).toBe(
        false,
      );
    }

    // Lenis smooth scroll initializes cleanly and activates lenis-smooth on wheel scroll
    await expect(page.locator("html")).toHaveClass(/\blenis\b/);
    await page.mouse.wheel(0, 320);
    await expect(page.locator("html")).toHaveClass(/lenis-smooth/);
    await page.waitForFunction(() => window.scrollY > 50);
    await page.evaluate(() => window.scrollTo(0, 0));

    // Ensure desktop header and navigation drawer stay fixed in place when scrolling down
    await page.setViewportSize({ width: 1280, height: 800 });
    const navRectsBeforeScroll = await page.evaluate(() => {
      const h = document.querySelector("header")?.getBoundingClientRect();
      const a = document.querySelector("aside")?.getBoundingClientRect();
      const firstItem = document
        .querySelector("aside md-list-item, aside a")
        ?.getBoundingClientRect();
      return {
        headerTop: h ? Math.round(h.top) : -999,
        asideTop: a ? Math.round(a.top) : -999,
        asideLeft: a ? Math.round(a.left) : -999,
        firstItemTop: firstItem ? Math.round(firstItem.top) : -999,
      };
    });
    await page.evaluate(() => window.scrollTo(0, 750));
    await expect(page.locator("header")).toHaveAttribute("data-scrolled", "true");
    const headerBackdrop = await page.locator("header").evaluate((el) => {
      const cs = getComputedStyle(el) as CSSStyleDeclaration & {
        webkitBackdropFilter?: string;
      };
      return cs.backdropFilter || cs.webkitBackdropFilter || "";
    });
    expect(headerBackdrop).toContain("blur(");
    const navRectsAfterScroll = await page.evaluate(() => {
      const h = document.querySelector("header")?.getBoundingClientRect();
      const a = document.querySelector("aside")?.getBoundingClientRect();
      const firstItem = document
        .querySelector("aside md-list-item, aside a")
        ?.getBoundingClientRect();
      return {
        headerTop: h ? Math.round(h.top) : -999,
        asideTop: a ? Math.round(a.top) : -999,
        asideLeft: a ? Math.round(a.left) : -999,
        firstItemTop: firstItem ? Math.round(firstItem.top) : -999,
      };
    });
    expect(navRectsBeforeScroll.headerTop).toBe(0);
    expect(navRectsBeforeScroll.asideTop).toBe(64);
    expect(navRectsAfterScroll).toEqual(navRectsBeforeScroll);

    // Persistent 28px corner masks stay fixed around <main> edges during scroll
    const cornerMaskCountWhileScrolled = await page.evaluate(() => {
      return Array.from(document.querySelectorAll("svg")).filter((svg) => {
        const rect = svg.getBoundingClientRect();
        const cs = getComputedStyle(svg);
        const parentCs = svg.parentElement ? getComputedStyle(svg.parentElement) : cs;
        const isFixed = cs.position === "fixed" || parentCs.position === "fixed";
        return (
          isFixed &&
          Math.round(rect.width) === 28 &&
          Math.round(rect.height) === 28 &&
          (Math.round(rect.top) === 64 || Math.round(rect.bottom) === 784)
        );
      }).length;
    });
    expect(cornerMaskCountWhileScrolled).toBe(4);
    await page.evaluate(() => window.scrollTo(0, 0));

    // Keyboard Tab focuses skip-to-main-content first
    await page.keyboard.press("Tab");
    const focusedHref = await page.evaluate(() => {
      const active = document.activeElement as HTMLAnchorElement | null;
      return active?.getAttribute("href") ?? null;
    });
    expect(focusedHref).toBe("#main-content");

    // Combined Theme Menu switches Light/Dark mode + dynamic Material You seed color and persists
    const initialPrimary = await page.evaluate(() =>
      getComputedStyle(document.documentElement)
        .getPropertyValue("--md-sys-color-primary")
        .trim()
        .toLowerCase(),
    );

    const themeToggle = page.getByRole("button", { name: /Theme:/i });
    await themeToggle.click();
    const themeMenu = page.getByRole("menu");
    await expect(themeMenu).toBeVisible();

    await themeMenu.getByRole("menuitemradio", { name: /^Light$/i }).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");

    await themeMenu.getByRole("menuitemradio", { name: /^Dark$/i }).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");

    await themeMenu.getByRole("button", { name: "Ocean Blue", exact: true }).click();
    await expect(page.locator("html")).toHaveAttribute(
      "data-source-color",
      "#2563EB",
    );

    await page.keyboard.press("Escape");
    await expect(themeMenu).toBeHidden();

    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await expect(page.locator("html")).toHaveAttribute(
      "data-source-color",
      "#2563EB",
    );

    const updatedPrimary = await page.evaluate(() =>
      getComputedStyle(document.documentElement)
        .getPropertyValue("--md-sys-color-primary")
        .trim()
        .toLowerCase(),
    );
    expect(updatedPrimary).not.toBe(initialPrimary);

    // Footer renders cleanly with synchronized Material You color swatches and no mouse trail canvas
    const footer = page.locator("footer");
    await footer.scrollIntoViewIfNeeded();
    await expect(footer).toBeVisible();
    await expect(footer.locator("canvas")).toHaveCount(0);

    await expect(footer.getByText("Ocean Blue")).toBeVisible();
    await footer
      .getByRole("button", { name: "Wild Berry", exact: true })
      .click();
    await expect(page.locator("html")).toHaveAttribute(
      "data-source-color",
      "#B8336A",
    );
    await expect(footer.getByText("Wild Berry")).toBeVisible();

    const berryPrimary = await page.evaluate(() =>
      getComputedStyle(document.documentElement)
        .getPropertyValue("--md-sys-color-primary")
        .trim()
        .toLowerCase(),
    );
    expect(berryPrimary).not.toBe(updatedPrimary);

    await footer
      .getByRole("button", { name: "Bloom Green", exact: true })
      .click();
    await expect(page.locator("html")).toHaveAttribute(
      "data-source-color",
      "#356A45",
    );

    // Scroll reveal marks revealed elements as visible and nav item renders cleanly without underline
    await expect(
      page.locator("aside md-list-item, aside a").first(),
    ).toBeVisible();
    await expect(page.locator(".m3-nav-underline")).toHaveCount(0);
    await expect(page.locator(".reveal-element.is-revealed").first()).toBeVisible();

    // Scroll to #blur-reveal and verify IntersectionObserver triggers pure CSS @keyframes blur-reveal-in
    await blurReveal.scrollIntoViewIfNeeded();
    await expect(blurReveal).toHaveClass(/\bis-revealed\b/);
    await expect(blurReveal).toHaveAttribute("data-revealed", "true");
    await expect
      .poll(async () =>
        blurReveal.evaluate((el) => {
          const cs = getComputedStyle(el);
          return {
            animationName: cs.animationName,
            opacity: Number.parseFloat(cs.opacity),
            filter: cs.filter,
          };
        }),
      )
      .toEqual({
        animationName: "blur-reveal-in",
        opacity: 1,
        filter: "blur(0px)",
      });

    const heroCtaRipple = page.locator(".m3-ripple-surface").first();
    await heroCtaRipple.dispatchEvent("pointerdown", { clientX: 20, clientY: 16 });
    const hasRippleVars = await heroCtaRipple.evaluate((el) =>
      Boolean(el.style.getPropertyValue("--ripple-x") && el.style.getPropertyValue("--ripple-size")),
    );
    expect(hasRippleVars).toBe(true);

    // Responsive overflow check across phone, tablet, and desktop
    for (const viewport of [
      { width: 390, height: 844 },
      { width: 768, height: 1024 },
      { width: 1280, height: 800 },
    ]) {
      await page.setViewportSize(viewport);
      const overflow = await page.evaluate(
        () =>
          document.documentElement.scrollWidth >
          document.documentElement.clientWidth,
      );
      expect(overflow).toBe(false);
    }

    // Reduced motion zeroes transitions/animations cleanly
    await page.emulateMedia({ reducedMotion: "reduce" });
    const maxTransitionSeconds = await page.evaluate(() => {
      const style = getComputedStyle(document.body);
      const parseDuration = (val: string) =>
        Number.parseFloat(val.replace("ms", "").replace("s", "")) || 0;
      return parseDuration(style.transitionDuration);
    });
    expect(maxTransitionSeconds).toBeLessThanOrEqual(0.02);

    await expect
      .poll(async () =>
        blurReveal.evaluate((el) => {
          const cs = getComputedStyle(el);
          return {
            animationName: cs.animationName,
            opacity: Number.parseFloat(cs.opacity),
            filter: cs.filter,
            transform: cs.transform,
          };
        }),
      )
      .toEqual({
        animationName: "m3-fade-in",
        opacity: 1,
        filter: "none",
        transform: "none",
      });

    // Verify scroll-driven Blur-to-Focus on /en/learn lesson cards
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/en/learn");
    const scrollBlurCards = page.locator(
      '[data-reveal-variant="blur"][data-scroll-driven="true"]',
    );
    await expect(scrollBlurCards.last()).toBeAttached();

    // Position the last card partially into the bottom viewport edge to confirm mid-scroll blur
    const midScrollState = await scrollBlurCards.last().evaluate((el) => {
      const rect = el.getBoundingClientRect();
      const targetY = window.scrollY + rect.top - (window.innerHeight - 40);
      window.scrollTo(0, targetY);
      const cs = getComputedStyle(el);
      const match = cs.filter.match(/blur\(([0-9.]+)px\)/);
      return {
        animationName: cs.animationName,
        opacity: Number.parseFloat(cs.opacity),
        blurPx: match ? Number.parseFloat(match[1]) : 0,
      };
    });
    expect(midScrollState.animationName).toBe("blur-scroll-scrub");
    expect(midScrollState.blurPx).toBeGreaterThan(2);
    expect(midScrollState.opacity).toBeLessThan(0.95);

    // Scrolling to the bottom settles the final row cleanly into sharp focus above the footer
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await expect
      .poll(async () =>
        scrollBlurCards.last().evaluate((el) => {
          const cs = getComputedStyle(el);
          return {
            opacity: Number.parseFloat(cs.opacity),
            filter: cs.filter,
          };
        }),
      )
      .toEqual({
        opacity: 1,
        filter: "blur(0px)",
      });

    // Verify lesson reader Previous/Next cards and wrapping links never clip or overflow across desktop & mobile
    await page.goto("/en/learn/html/html-document-head-metadata");
    for (const viewport of [
      { width: 1280, height: 800 },
      { width: 390, height: 844 },
    ]) {
      await page.setViewportSize(viewport);
      const lessonNavAudit = await page.evaluate(() => {
        const links = Array.from(
          document.querySelectorAll("article nav a"),
        ) as HTMLAnchorElement[];
        return {
          linkCount: links.length,
          anyClipped: links.some((link) => {
            const box = link.getBoundingClientRect();
            const childrenOverflow = Array.from(
              link.querySelectorAll("span, md-icon, svg"),
            ).some((child) => {
              const r = child.getBoundingClientRect();
              return r.left < box.left - 1 || r.right > box.right + 1;
            });
            return (
              link.scrollWidth > link.clientWidth + 1 || childrenOverflow
            );
          }),
          docOverflow:
            document.documentElement.scrollWidth >
            document.documentElement.clientWidth,
        };
      });
      expect(lessonNavAudit.linkCount).toBeGreaterThanOrEqual(2);
      expect(lessonNavAudit.anyClipped).toBe(false);
      expect(lessonNavAudit.docOverflow).toBe(false);
    }
  });
});
