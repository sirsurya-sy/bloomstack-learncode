import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";

import { BlurReveal } from "@/components/transitions/BlurReveal";
import { BlurText } from "@/components/transitions/BlurText";
import { ScrollReveal } from "@/components/transitions/ScrollReveal";
import {
  LessonMotionBlock,
  MdxHeadingReveal,
  StaggeredContent,
} from "@/components/transitions/StaggeredContent";
import {
  LessonGridSkeleton,
  PathCardsSkeleton,
  SearchResultsSkeleton,
  Skeleton,
  TechCardsSkeleton,
} from "@/components/ui/Skeleton";
import { observeElementReveal } from "@/lib/animations/observe-reveal";
import { attachBlurReveal } from "@/lib/animations/use-blur-reveal";

describe("Skeleton shimmer component", () => {
  it("renders default 3 text shimmer lines cleanly", () => {
    const html = renderToStaticMarkup(<Skeleton />);
    const matches = html.match(/animate-shimmer/g) ?? [];
    expect(matches.length).toBe(3);
  });

  it("supports custom line counts and circular/rectangular variants", () => {
    const customLines = renderToStaticMarkup(<Skeleton lines={5} />);
    expect((customLines.match(/animate-shimmer/g) ?? []).length).toBe(5);

    const circular = renderToStaticMarkup(
      <Skeleton variant="circular" className="h-10 w-10" />,
    );
    expect(circular).toContain("rounded-full");
    expect(circular).toContain("h-10 w-10");

    const rect = renderToStaticMarkup(
      <Skeleton variant="rectangular" className="h-24 w-full" />,
    );
    expect(rect).toContain("rounded-2xl");
    expect(rect).toContain("h-24 w-full");
  });

  it("renders proportional grid/list skeleton fallbacks", () => {
    const tech = renderToStaticMarkup(<TechCardsSkeleton count={3} />);
    const paths = renderToStaticMarkup(<PathCardsSkeleton count={2} />);
    const lessons = renderToStaticMarkup(<LessonGridSkeleton count={4} columns={2} />);
    const search = renderToStaticMarkup(<SearchResultsSkeleton count={2} />);

    expect(tech).toContain('aria-busy="true"');
    expect(paths).toContain("md:grid-cols-2");
    expect(lessons).toContain("md:grid-cols-2");
    expect(search).toContain("animate-shimmer");
  });
});

describe("Motion choreography primitives", () => {
  it("renders StaggeredContent children, LessonMotionBlock, and MdxHeadingReveal ids cleanly in SSR", () => {
    const html = renderToStaticMarkup(
      <div>
        <LessonMotionBlock variant="instant" delay={0}>
          <nav aria-label="Breadcrumb">Home</nav>
        </LessonMotionBlock>
        <MdxHeadingReveal as="h2" id="sec-1" index={0} className="font-semibold">
          Section One
        </MdxHeadingReveal>
        <StaggeredContent delayPerItem={0.1} variant="slideLeft">
          <div key="a">Example A</div>
          <div key="b">Example B</div>
        </StaggeredContent>
      </div>,
    );

    expect(html).toContain('aria-label="Breadcrumb"');
    expect(html).toContain('id="sec-1"');
    expect(html).toContain("Example A");
    expect(html).toContain("Example B");
  });
});

function createFakeElement(id = "blur-reveal") {
  const classes = new Set<string>();
  const listeners = new Map<string, Set<(event: unknown) => void>>();
  const dataset: Record<string, string> = {};
  const style: Record<string, string> = {};

  const node = {
    id,
    dataset,
    style,
    classList: {
      add: (...tokens: string[]) => {
        for (const token of tokens) classes.add(token);
      },
      remove: (...tokens: string[]) => {
        for (const token of tokens) classes.delete(token);
      },
      contains: (token: string) => classes.has(token),
    },
    addEventListener: (type: string, listener: (event: unknown) => void) => {
      const group = listeners.get(type) ?? new Set();
      group.add(listener);
      listeners.set(type, group);
    },
    removeEventListener: (type: string, listener: (event: unknown) => void) => {
      listeners.get(type)?.delete(listener);
    },
    dispatch: (type: string, event: Record<string, unknown> = {}) => {
      for (const listener of listeners.get(type) ?? []) {
        listener({ target: node, ...event });
      }
    },
  };

  return node;
}

describe("BlurReveal component and pure CSS + IntersectionObserver engine", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("renders BlurReveal with default #blur-reveal id cleanly in SSR", () => {
    const html = renderToStaticMarkup(
      <BlurReveal className="space-y-1">
        <h2>Curated Learning Paths</h2>
        <p>Follow ordered lessons.</p>
      </BlurReveal>,
    );

    expect(html).toContain('id="blur-reveal"');
    expect(html).toContain('class="space-y-1"');
    expect(html).toContain("Curated Learning Paths");
    expect(html).not.toContain("is-revealed");
  });

  it("triggers #blur-reveal only when IntersectionObserver reports visibility and cleans up on once", () => {
    const callbacks: Array<
      (entries: Array<Partial<IntersectionObserverEntry>>) => void
    > = [];
    const observe = vi.fn();
    const unobserve = vi.fn();
    const disconnect = vi.fn();

    class FakeIntersectionObserver {
      constructor(
        cb: (entries: Array<Partial<IntersectionObserverEntry>>) => void,
      ) {
        callbacks.push(cb);
      }
      observe = observe;
      unobserve = unobserve;
      disconnect = disconnect;
    }

    vi.stubGlobal("IntersectionObserver", FakeIntersectionObserver);
    vi.stubGlobal("window", {
      location: { hash: "" },
      matchMedia: () => ({ matches: false }),
    });

    const node = createFakeElement("blur-reveal");
    const cleanup = attachBlurReveal(node as unknown as HTMLElement);

    expect(observe).toHaveBeenCalledWith(node);
    expect(node.classList.contains("is-revealed")).toBe(false);

    callbacks[0]?.([
      {
        isIntersecting: false,
        boundingClientRect: { height: 60, bottom: 900 } as DOMRectReadOnly,
      },
    ]);
    expect(node.classList.contains("is-revealed")).toBe(false);

    callbacks[0]?.([
      {
        isIntersecting: true,
        boundingClientRect: { height: 60, bottom: 500 } as DOMRectReadOnly,
      },
    ]);
    expect(node.classList.contains("is-revealed")).toBe(true);
    expect(node.dataset.revealed).toBe("true");
    expect(unobserve).toHaveBeenCalledWith(node);
    expect(disconnect).toHaveBeenCalled();

    node.dispatch("animationend", { animationName: "blur-reveal-in" });
    expect(node.style.willChange).toBe("auto");

    cleanup();
  });

  it("reveals immediately when element is already scrolled past above the viewport or focused", () => {
    const callbacks: Array<
      (entries: Array<Partial<IntersectionObserverEntry>>) => void
    > = [];
    const disconnect = vi.fn();

    class FakeIntersectionObserver {
      constructor(
        cb: (entries: Array<Partial<IntersectionObserverEntry>>) => void,
      ) {
        callbacks.push(cb);
      }
      observe = vi.fn();
      unobserve = vi.fn();
      disconnect = disconnect;
    }

    vi.stubGlobal("IntersectionObserver", FakeIntersectionObserver);
    vi.stubGlobal("window", {
      location: { hash: "" },
      matchMedia: () => ({ matches: false }),
    });

    const passedNode = createFakeElement("blur-reveal");
    const cleanupPassed = attachBlurReveal(passedNode as unknown as HTMLElement);
    callbacks[0]?.([
      {
        isIntersecting: false,
        boundingClientRect: { height: 64, bottom: -20 } as DOMRectReadOnly,
      },
    ]);
    expect(passedNode.classList.contains("is-revealed")).toBe(true);
    cleanupPassed();

    const focusNode = createFakeElement("blur-reveal");
    const cleanupFocus = attachBlurReveal(focusNode as unknown as HTMLElement, {
      delay: 120,
    });
    focusNode.dispatch("focusin");
    expect(focusNode.classList.contains("is-revealed")).toBe(true);
    expect(focusNode.style.animationDelay).toBe("0ms");
    expect(disconnect).toHaveBeenCalled();
    cleanupFocus();
  });

  it("supports reduced motion via IntersectionObserver fade without animation overrides and falls back without IO", () => {
    const callbacks: Array<
      (entries: Array<Partial<IntersectionObserverEntry>>) => void
    > = [];

    class FakeIntersectionObserver {
      constructor(
        cb: (entries: Array<Partial<IntersectionObserverEntry>>) => void,
      ) {
        callbacks.push(cb);
      }
      observe = vi.fn();
      unobserve = vi.fn();
      disconnect = vi.fn();
    }

    vi.stubGlobal("IntersectionObserver", FakeIntersectionObserver);
    vi.stubGlobal("window", {
      location: { hash: "" },
      matchMedia: () => ({ matches: true }),
    });

    const reducedNode = createFakeElement("blur-reveal");
    const cleanupReduced = attachBlurReveal(
      reducedNode as unknown as HTMLElement,
      { duration: 600, delay: 150 },
    );
    expect(reducedNode.classList.contains("is-revealed")).toBe(false);
    expect(reducedNode.style.animationDuration).toBeUndefined();

    callbacks[0]?.([
      {
        isIntersecting: true,
        boundingClientRect: { height: 60, bottom: 400 } as DOMRectReadOnly,
      },
    ]);
    expect(reducedNode.classList.contains("is-revealed")).toBe(true);
    cleanupReduced();

    vi.stubGlobal("IntersectionObserver", undefined);
    const fallbackNode = createFakeElement("blur-reveal");
    const cleanupFallback = observeElementReveal(
      fallbackNode as unknown as HTMLElement,
      { once: true },
    );
    expect(fallbackNode.classList.contains("is-revealed")).toBe(true);
    expect(fallbackNode.dataset.revealed).toBe("true");
    cleanupFallback();
  });

  it("defines pure CSS @keyframes with filter: blur() and opacity for #blur-reveal and reduced-motion rules", () => {
    const css = readFileSync(
      resolve(process.cwd(), "app/globals.css"),
      "utf8",
    );

    expect(css).toMatch(/@keyframes\s+blur-reveal-in\s*\{[\s\S]*filter:\s*blur\(/);
    expect(css).toMatch(/@keyframes\s+blur-reveal-in\s*\{[\s\S]*opacity:\s*0/);
    expect(css).toMatch(/#blur-reveal(?:,\s*\.blur-reveal)?\s*\{[\s\S]*filter:\s*blur\(/);
    expect(css).toMatch(/#blur-reveal\.is-revealed[\s\S]*animation:\s*blur-reveal-in/);
    expect(css).toMatch(
      /@media\s*\(prefers-reduced-motion:\s*reduce\)[\s\S]*#blur-reveal[\s\S]*filter:\s*none/,
    );
  });

  it("renders BlurText staggered words and ScrollReveal blur/scroll-driven attributes cleanly in SSR", () => {
    const blurTextHtml = renderToStaticMarkup(
      <BlurText as="h2" text="Core Technologies" className="font-medium" />,
    );
    expect(blurTextHtml).toContain('aria-label="Core Technologies"');
    expect(blurTextHtml).toContain("blur-text-word");
    expect(blurTextHtml).toContain("--blur-word-index:0");
    expect(blurTextHtml).toContain("--blur-word-index:1");

    const cardHtml = renderToStaticMarkup(
      <ScrollReveal variant="blur" scrollDriven staggerIndex={1} className="h-full">
        <div>Lesson Card</div>
      </ScrollReveal>,
    );
    expect(cardHtml).toContain("reveal-element");
    expect(cardHtml).toContain('data-reveal-variant="blur"');
    expect(cardHtml).toContain('data-scroll-driven="true"');
    expect(cardHtml).toContain('data-stagger="1"');
  });

  it("defines CSS scroll-driven animation-timeline: view(), staggered blur-in, and frosted header styles", () => {
    const css = readFileSync(
      resolve(process.cwd(), "app/globals.css"),
      "utf8",
    );

    expect(css).toMatch(/@supports\s*\(animation-timeline:\s*view\(\)\)/);
    expect(css).toMatch(/@keyframes\s+blur-scroll-scrub\s*\{[\s\S]*filter:\s*blur\(/);
    expect(css).toMatch(/animation-timeline:\s*view\(\)/);
    expect(css).toMatch(/@keyframes\s+blur-word-in\s*\{[\s\S]*filter:\s*blur\(/);
    expect(css).toMatch(/\.m3-header-scrolled\s*\{[\s\S]*backdrop-filter:\s*blur\(/);
    expect(css).toMatch(
      /@media\s*\(prefers-reduced-motion:\s*reduce\)[\s\S]*animation-timeline:\s*auto/,
    );
  });
});
