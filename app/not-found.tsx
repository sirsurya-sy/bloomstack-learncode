import { M3Button, M3Card } from "@/components/m3";

export default function GlobalNotFoundPage() {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-[var(--md-sys-color-background)] p-6 text-[var(--md-sys-color-on-background)]">
      <M3Card variant="outlined" className="max-w-md space-y-4 p-6">
        <h1 className="md-typescale-headline-medium">Page not found</h1>
        <p className="md-typescale-body-medium text-[var(--md-sys-color-on-surface-variant)]">
          The requested page or translation is unavailable.
        </p>
        <div className="flex flex-wrap gap-3">
          <M3Button variant="filled" href="/en">
            English Home
          </M3Button>
          <M3Button variant="tonal" href="/id">
            Beranda Indonesia
          </M3Button>
        </div>
      </M3Card>
    </main>
  );
}
