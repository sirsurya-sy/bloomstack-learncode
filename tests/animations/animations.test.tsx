import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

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
