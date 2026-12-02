export default function PlaygroundLoading() {
  return (
    <div
      aria-busy="true"
      aria-live="polite"
      className="mx-auto flex max-w-6xl flex-col gap-6 animate-pulse"
    >
      <div className="space-y-2">
        <div className="h-8 w-64 rounded-xl bg-[var(--md-sys-color-surface-container-high)]" />
        <div className="h-5 w-96 max-w-full rounded-lg bg-[var(--md-sys-color-surface-container)]" />
      </div>
      <div className="h-12 w-full rounded-2xl bg-[var(--md-sys-color-surface-container-low)]" />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="h-80 rounded-2xl bg-[var(--md-sys-color-surface-container-low)]" />
        <div className="h-80 rounded-2xl bg-[var(--md-sys-color-surface-container-low)]" />
      </div>
    </div>
  );
}
