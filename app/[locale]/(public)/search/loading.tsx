export default function SearchLoading() {
  return (
    <div
      aria-busy="true"
      aria-live="polite"
      className="mx-auto flex max-w-4xl flex-col gap-6 animate-pulse"
    >
      <div className="space-y-2">
        <div className="h-8 w-52 rounded-xl bg-[var(--md-sys-color-surface-container-high)]" />
        <div className="h-5 w-96 max-w-full rounded-lg bg-[var(--md-sys-color-surface-container)]" />
      </div>
      <div className="h-14 w-full rounded-xl bg-[var(--md-sys-color-surface-container-low)]" />
      <div className="space-y-3">
        {[0, 1, 2].map((idx) => (
          <div
            key={idx}
            className="h-24 rounded-2xl border border-[var(--md-sys-color-outline-variant)]/40 bg-[var(--md-sys-color-surface-container-low)]"
          />
        ))}
      </div>
    </div>
  );
}
