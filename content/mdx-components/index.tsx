import type { ReactNode } from "react";

import { CodeBlockClient } from "@/components/learning/CodeBlockClient";
import { M3Card, M3Icon } from "@/components/m3";
import { InlinePlayground } from "@/components/playground/InlinePlayground";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import type { Locale } from "@/lib/i18n/locales";

export interface MdxRenderContext {
  locale: Locale;
  dictionary: Dictionary;
}

const calloutStyles = {
  info: {
    container:
      "bg-[var(--md-sys-color-secondary-container)] text-[var(--md-sys-color-on-secondary-container)]",
    icon: "info",
  },
  tip: {
    container:
      "bg-[var(--md-sys-color-tertiary-container)] text-[var(--md-sys-color-on-tertiary-container)]",
    icon: "lightbulb",
  },
  warning: {
    container:
      "bg-[var(--md-sys-color-error-container)] text-[var(--md-sys-color-on-error-container)]",
    icon: "warning",
  },
} as const;

export function MdxCallout({
  tone = "info",
  title,
  children,
}: {
  tone?: string;
  title?: string;
  children?: ReactNode;
}) {
  const style =
    tone === "tip" || tone === "warning"
      ? calloutStyles[tone]
      : calloutStyles.info;

  return (
    <aside
      className={`my-4 flex items-start gap-3 rounded-2xl p-4 ${style.container}`}
    >
      <M3Icon name={style.icon} className="mt-0.5 shrink-0" />
      <div className="min-w-0 flex-1 space-y-1">
        {title ? (
          <p className="md-typescale-title-small font-semibold">{title}</p>
        ) : null}
        <div className="md-typescale-body-medium">{children}</div>
      </div>
    </aside>
  );
}

export function MdxCodeBlock({
  title,
  language,
  code,
  ctx,
}: {
  title?: string;
  language?: string;
  code: string;
  ctx: MdxRenderContext;
}) {
  return (
    <CodeBlockClient
      title={title}
      language={language}
      code={code}
      copyLabel={ctx.dictionary.lesson.copyCode}
      copiedFeedback={ctx.dictionary.lesson.copiedFeedback}
    />
  );
}

export function MdxExpectedOutput({
  title,
  summary,
  children,
  ctx,
}: {
  title?: string;
  summary?: string;
  children?: ReactNode;
  ctx: MdxRenderContext;
}) {
  return (
    <M3Card variant="outlined" className="my-4 p-4">
      <div className="flex items-center gap-2 text-[var(--md-sys-color-primary)]">
        <M3Icon name="check_circle" />
        <h4 className="md-typescale-title-small font-semibold">
          {title || ctx.dictionary.lesson.expectedOutputTitle}
        </h4>
      </div>
      <div className="md-typescale-body-medium mt-2 text-[var(--md-sys-color-on-surface-variant)]">
        {summary ? <p>{summary}</p> : null}
        {children}
      </div>
    </M3Card>
  );
}

export function MdxPlaygroundPlaceholder({
  title,
  slug,
  html,
  css,
  js,
  ctx,
}: {
  title?: string;
  slug?: string;
  html?: string;
  css?: string;
  js?: string;
  ctx: MdxRenderContext;
}) {
  return (
    <InlinePlayground
      locale={ctx.locale}
      dictionary={ctx.dictionary}
      title={title}
      slug={slug}
      initialHtml={html}
      initialCss={css}
      initialJs={js}
    />
  );
}
