import { M3Card } from "@/components/m3";

export interface SkeletonProps {
  className?: string;
  lines?: number;
  variant?: "text" | "circular" | "rectangular";
}

const SHIMMER_BASE =
  "bg-gradient-to-r from-surface-container via-surface-container-high to-surface-container animate-shimmer";

/**
 * Reusable Material You skeleton shimmer block supporting text lines,
 * circular avatars/icons, and rectangular media/card placeholders.
 */
export function Skeleton({
  className,
  lines = 3,
  variant = "text",
}: SkeletonProps) {
  if (variant === "circular") {
    return (
      <div
        aria-hidden="true"
        className={`rounded-full ${SHIMMER_BASE} ${className ?? "h-12 w-12"}`}
      />
    );
  }

  if (variant === "rectangular") {
    return (
      <div
        aria-hidden="true"
        className={`rounded-2xl ${SHIMMER_BASE} ${className ?? "h-32 w-full"}`}
      />
    );
  }

  const lineCount = Math.max(1, lines);

  return (
    <div aria-hidden="true" className={`space-y-2.5 ${className ?? ""}`}>
      {Array.from({ length: lineCount }, (_, index) => {
        const isLast = lineCount > 1 && index === lineCount - 1;
        return (
          <div
            key={index}
            className={`h-3.5 rounded-full ${SHIMMER_BASE} ${
              isLast ? "w-2/3" : "w-full"
            }`}
          />
        );
      })}
    </div>
  );
}

/**
 * Proportional skeleton fallbacks for public grid and list Suspense boundaries.
 */
export function TechCardsSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div
      aria-busy="true"
      className="grid grid-cols-1 gap-5 md:grid-cols-3"
    >
      {Array.from({ length: count }, (_, index) => (
        <M3Card
          key={index}
          variant="outlined"
          className="flex h-full flex-col justify-between overflow-hidden"
        >
          <div>
            <div className="flex h-36 items-center justify-center border-b border-[var(--md-sys-color-outline-variant)]/50 bg-[var(--md-sys-color-surface-container-low)] p-4">
              <Skeleton variant="rectangular" className="h-24 w-24 rounded-2xl" />
            </div>
            <div className="space-y-3 p-5">
              <Skeleton variant="rectangular" className="h-6 w-1/2 rounded-full" />
              <Skeleton variant="text" lines={2} />
            </div>
          </div>
          <div className="px-5 pb-5">
            <Skeleton variant="rectangular" className="h-10 w-36 rounded-full" />
          </div>
        </M3Card>
      ))}
    </div>
  );
}

export function CompactTechCardsSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div
      aria-busy="true"
      className="grid grid-cols-1 gap-5 md:grid-cols-3"
    >
      {Array.from({ length: count }, (_, index) => (
        <M3Card
          key={index}
          variant="outlined"
          className="flex h-full flex-col justify-between gap-4 p-5"
        >
          <div className="flex items-start gap-4">
            <Skeleton variant="rectangular" className="h-13 w-13 shrink-0 rounded-xl" />
            <div className="min-w-0 flex-1 space-y-2">
              <Skeleton variant="rectangular" className="h-5 w-2/3 rounded-full" />
              <Skeleton variant="text" lines={2} />
            </div>
          </div>
          <Skeleton variant="rectangular" className="h-10 w-36 rounded-full" />
        </M3Card>
      ))}
    </div>
  );
}

export function PathCardsSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div
      aria-busy="true"
      className="grid grid-cols-1 gap-5 md:grid-cols-2"
    >
      {Array.from({ length: count }, (_, index) => (
        <M3Card
          key={index}
          variant="elevated"
          className="flex h-full flex-col justify-between gap-5 border border-[var(--md-sys-color-outline-variant)]/70 p-6"
        >
          <div className="space-y-3">
            <Skeleton variant="rectangular" className="h-6 w-36 rounded-full" />
            <Skeleton variant="rectangular" className="h-7 w-3/4 rounded-full" />
            <Skeleton variant="text" lines={2} />
          </div>
          <Skeleton variant="rectangular" className="h-10 w-32 rounded-full" />
        </M3Card>
      ))}
    </div>
  );
}

export function LessonGridSkeleton({
  count = 6,
  columns = 3,
}: {
  count?: number;
  columns?: 2 | 3;
}) {
  const gridClass =
    columns === 2
      ? "grid grid-cols-1 gap-4 md:grid-cols-2"
      : "grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3";

  return (
    <div aria-busy="true" className={gridClass}>
      {Array.from({ length: count }, (_, index) => (
        <M3Card
          key={index}
          variant="outlined"
          className="flex h-full flex-col justify-between gap-4 p-5"
        >
          <div className="space-y-3">
            <Skeleton variant="rectangular" className="h-5 w-24 rounded-full" />
            <Skeleton variant="rectangular" className="h-6 w-4/5 rounded-full" />
            <Skeleton variant="text" lines={2} />
          </div>
          <div className="flex items-center justify-between pt-2">
            <Skeleton variant="rectangular" className="h-4 w-28 rounded-full" />
            <Skeleton variant="rectangular" className="h-8 w-24 rounded-full" />
          </div>
        </M3Card>
      ))}
    </div>
  );
}

export function SearchResultsSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div aria-busy="true" className="space-y-3">
      <Skeleton variant="rectangular" className="h-4 w-32 rounded-full" />
      {Array.from({ length: count }, (_, index) => (
        <M3Card
          key={index}
          variant="outlined"
          className="flex flex-col justify-between gap-3 p-5 sm:flex-row sm:items-center"
        >
          <div className="min-w-0 flex-1 space-y-2.5">
            <Skeleton variant="rectangular" className="h-5 w-36 rounded-full" />
            <Skeleton variant="rectangular" className="h-5 w-1/2 rounded-full" />
            <Skeleton variant="text" lines={1} />
          </div>
          <Skeleton variant="rectangular" className="h-10 w-32 shrink-0 rounded-full" />
        </M3Card>
      ))}
    </div>
  );
}
