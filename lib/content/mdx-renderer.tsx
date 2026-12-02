import type {
  Blockquote,
  Code,
  Heading,
  InlineCode,
  Link,
  List,
  ListItem,
  Nodes,
  Paragraph,
  PhrasingContent,
  Table,
  TableCell,
  TableRow,
  Text,
} from "mdast";
import { Fragment, type ReactNode } from "react";

import { M3Divider } from "@/components/m3";
import { MdxHeadingReveal } from "@/components/transitions/StaggeredContent";
import {
  MdxCallout,
  MdxCodeBlock,
  MdxExpectedOutput,
  MdxPlaygroundPlaceholder,
  type MdxRenderContext,
} from "@/content/mdx-components";
import {
  extractHeadingText,
  isSafeHref,
  slugifyHeading,
  validateAndParseMdx,
  type MdxJsxAttributeNode,
  type MdxJsxElementNode,
} from "@/lib/content/mdx-validator";

function readStringProps(
  attributes: readonly MdxJsxAttributeNode[],
): Record<string, string> {
  const props: Record<string, string> = {};
  for (const attr of attributes) {
    if (attr.type === "mdxJsxAttribute" && attr.name && typeof attr.value === "string") {
      props[attr.name] = attr.value;
    }
  }
  return props;
}

function renderNodes(
  nodes: readonly Nodes[],
  ctx: MdxRenderContext,
  headingCounts: Map<string, number>,
  staggerCounter: { value: number },
): ReactNode[] {
  return nodes.map((node, index) =>
    renderNode(node, `${index}`, ctx, headingCounts, staggerCounter),
  );
}

function renderNode(
  node: Nodes,
  key: string,
  ctx: MdxRenderContext,
  headingCounts: Map<string, number>,
  staggerCounter: { value: number },
): ReactNode {
  switch (node.type) {
    case "heading": {
      const heading = node as Heading;
      const text = extractHeadingText(heading.children);
      const base = slugifyHeading(text);
      const count = headingCounts.get(base) ?? 0;
      headingCounts.set(base, count + 1);
      const id = count === 0 ? base : `${base}-${count + 1}`;
      const children = renderNodes(
        heading.children,
        ctx,
        headingCounts,
        staggerCounter,
      );

      if (heading.depth === 1 || heading.depth === 2) {
        const headingIndex = staggerCounter.value++;
        return (
          <MdxHeadingReveal
            key={key}
            as="h2"
            id={id}
            index={headingIndex}
            className="md-typescale-title-large mt-8 mb-3 scroll-mt-24 font-semibold text-[var(--md-sys-color-on-surface)]"
          >
            {children}
          </MdxHeadingReveal>
        );
      }
      if (heading.depth === 3) {
        const headingIndex = staggerCounter.value++;
        return (
          <MdxHeadingReveal
            key={key}
            as="h3"
            id={id}
            index={headingIndex}
            className="md-typescale-title-medium mt-6 mb-2 scroll-mt-24 font-semibold text-[var(--md-sys-color-on-surface)]"
          >
            {children}
          </MdxHeadingReveal>
        );
      }
      return (
        <h4
          key={key}
          id={id}
          className="md-typescale-title-small mt-4 mb-2 font-semibold text-[var(--md-sys-color-on-surface)]"
        >
          {children}
        </h4>
      );
    }

    case "paragraph": {
      const p = node as Paragraph;
      return (
        <p
          key={key}
          className="md-typescale-body-large my-3 max-w-[70ch] leading-relaxed text-[var(--md-sys-color-on-surface)]"
        >
          {renderNodes(p.children, ctx, headingCounts, staggerCounter)}
        </p>
      );
    }

    case "text": {
      return <Fragment key={key}>{(node as Text).value}</Fragment>;
    }

    case "strong": {
      return (
        <strong key={key} className="font-semibold">
          {renderNodes(
            (node as { children: PhrasingContent[] }).children,
            ctx,
            headingCounts,
            staggerCounter,
          )}
        </strong>
      );
    }

    case "emphasis": {
      return (
        <em key={key}>
          {renderNodes(
            (node as { children: PhrasingContent[] }).children,
            ctx,
            headingCounts,
            staggerCounter,
          )}
        </em>
      );
    }

    case "inlineCode": {
      return (
        <code
          key={key}
          className="rounded bg-[var(--md-sys-color-surface-container-highest)] px-1.5 py-0.5 text-[0.875em] text-[var(--md-sys-color-on-surface)]"
        >
          {(node as InlineCode).value}
        </code>
      );
    }

    case "code": {
      const code = node as Code;
      return (
        <MdxCodeBlock
          key={key}
          language={code.lang ?? undefined}
          code={code.value}
          ctx={ctx}
        />
      );
    }

    case "list": {
      const list = node as List;
      const Tag = list.ordered ? "ol" : "ul";
      return (
        <Tag
          key={key}
          className={`my-3 max-w-[68ch] space-y-1.5 pl-6 ${
            list.ordered ? "list-decimal" : "list-disc"
          } md-typescale-body-large`}
        >
          {renderNodes(list.children, ctx, headingCounts, staggerCounter)}
        </Tag>
      );
    }

    case "listItem": {
      const item = node as ListItem;
      return (
        <li key={key} className="leading-relaxed">
          {renderNodes(item.children, ctx, headingCounts, staggerCounter)}
        </li>
      );
    }

    case "blockquote": {
      const quote = node as Blockquote;
      return (
        <blockquote
          key={key}
          className="my-4 rounded-r-xl border-l-4 border-[var(--md-sys-color-primary)] bg-[var(--md-sys-color-surface-container-low)] px-4 py-3 text-[var(--md-sys-color-on-surface-variant)]"
        >
          {renderNodes(quote.children, ctx, headingCounts, staggerCounter)}
        </blockquote>
      );
    }

    case "link": {
      const link = node as Link;
      if (!isSafeHref(link.url)) {
        return (
          <span key={key}>
            {renderNodes(link.children, ctx, headingCounts, staggerCounter)}
          </span>
        );
      }
      const external = /^https?:\/\//i.test(link.url);
      return (
        <a
          key={key}
          href={link.url}
          target={external ? "_blank" : undefined}
          rel={external ? "noopener noreferrer" : undefined}
          className="font-medium text-[var(--md-sys-color-primary)] underline underline-offset-4"
        >
          {renderNodes(link.children, ctx, headingCounts, staggerCounter)}
        </a>
      );
    }

    case "table": {
      const table = node as Table;
      const [header, ...rows] = table.children;
      return (
        <div key={key} className="my-4 overflow-x-auto">
          <table className="w-full border-collapse rounded-xl border border-[var(--md-sys-color-outline-variant)] text-left text-sm">
            {header ? (
              <thead className="bg-[var(--md-sys-color-surface-container)]">
                <tr>
                  {(header as TableRow).children.map((cell, ci) => (
                    <th
                      key={ci}
                      className="border-b border-[var(--md-sys-color-outline-variant)] px-4 py-2.5 font-semibold"
                    >
                      {renderNodes(
                        (cell as TableCell).children,
                        ctx,
                        headingCounts,
                        staggerCounter,
                      )}
                    </th>
                  ))}
                </tr>
              </thead>
            ) : null}
            <tbody>
              {rows.map((row, ri) => (
                <tr
                  key={ri}
                  className="border-b border-[var(--md-sys-color-outline-variant)] last:border-b-0"
                >
                  {(row as TableRow).children.map((cell, ci) => (
                    <td key={ci} className="px-4 py-2.5">
                      {renderNodes(
                        (cell as TableCell).children,
                        ctx,
                        headingCounts,
                        staggerCounter,
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    }

    case "thematicBreak": {
      return <M3Divider key={key} className="my-6" />;
    }

    default: {
      if (
        node.type === "mdxJsxFlowElement" ||
        node.type === "mdxJsxTextElement"
      ) {
        const jsx = node as unknown as MdxJsxElementNode;
        const props = readStringProps(jsx.attributes);
        const children = renderNodes(
          jsx.children,
          ctx,
          headingCounts,
          staggerCounter,
        );

        switch (jsx.name) {
          case "Callout":
            return (
              <MdxCallout key={key} tone={props.tone} title={props.title}>
                {children}
              </MdxCallout>
            );
          case "CodeBlock":
            return (
              <MdxCodeBlock
                key={key}
                title={props.title}
                language={props.language}
                code={props.code ?? ""}
                ctx={ctx}
              />
            );
          case "ExpectedOutput":
            return (
              <MdxExpectedOutput
                key={key}
                title={props.title}
                summary={props.summary}
                ctx={ctx}
              >
                {children}
              </MdxExpectedOutput>
            );
          case "PlaygroundPlaceholder":
            return (
              <MdxPlaygroundPlaceholder
                key={key}
                title={props.title}
                slug={props.slug}
                html={props.html}
                css={props.css}
                js={props.js}
                ctx={ctx}
              />
            );
          default:
            return null;
        }
      }
      return null;
    }
  }
}

export function ValidatedMdxContent({
  source,
  ctx,
  mode = "guest",
}: {
  source: string;
  ctx: MdxRenderContext;
  mode?: "guest" | "editor";
}) {
  const parsed = validateAndParseMdx(source);

  if (!parsed.ok) {
    if (mode === "editor") {
      return (
        <div
          role="alert"
          className="rounded-2xl border border-[var(--md-sys-color-error)] bg-[var(--md-sys-color-error-container)] p-4 text-[var(--md-sys-color-on-error-container)]"
        >
          <p className="md-typescale-title-small font-semibold">
            MDX Validation Errors
          </p>
          <ul className="mt-2 list-disc pl-5 text-sm">
            {parsed.errors.map((err, i) => (
              <li key={i}>{err}</li>
            ))}
          </ul>
        </div>
      );
    }

    return (
      <div
        role="status"
        className="rounded-2xl border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container-low)] p-5"
      >
        <p className="md-typescale-title-medium text-[var(--md-sys-color-on-surface)]">
          {ctx.dictionary.lesson.renderErrorGuestTitle}
        </p>
        <p className="md-typescale-body-medium mt-1 text-[var(--md-sys-color-on-surface-variant)]">
          {ctx.dictionary.lesson.renderErrorGuestBody}
        </p>
      </div>
    );
  }

  const headingCounts = new Map<string, number>();
  const staggerCounter = { value: 0 };
  return (
    <div className="mdx-article">
      {renderNodes(parsed.tree.children, ctx, headingCounts, staggerCounter)}
    </div>
  );
}
