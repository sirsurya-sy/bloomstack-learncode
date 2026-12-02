import type { Heading, Link, Nodes, PhrasingContent, Root } from "mdast";
import remarkGfm from "remark-gfm";
import remarkMdx from "remark-mdx";
import remarkParse from "remark-parse";
import { unified } from "unified";
import { visit } from "unist-util-visit";

export interface MdxJsxAttributeNode {
  type: "mdxJsxAttribute" | "mdxJsxExpressionAttribute";
  name?: string;
  value?: string | { type: string; value?: string } | null;
}

export interface MdxJsxElementNode {
  type: "mdxJsxFlowElement" | "mdxJsxTextElement";
  name: string | null;
  attributes: MdxJsxAttributeNode[];
  children: Nodes[];
}

export interface TocHeading {
  id: string;
  text: string;
  depth: 2 | 3;
}

export class MdxValidationError extends Error {
  readonly errors: readonly string[];

  constructor(errors: readonly string[]) {
    super(`Unsafe or invalid MDX content: ${errors.join("; ")}`);
    this.name = "MdxValidationError";
    this.errors = errors;
  }
}

export const ALLOWED_MDX_COMPONENTS = {
  Callout: ["tone", "title"],
  CodeBlock: ["title", "language", "code"],
  ExpectedOutput: ["title", "summary"],
  PlaygroundPlaceholder: ["title", "slug", "html", "css", "js"],
} as const;

export type AllowedMdxComponentName = keyof typeof ALLOWED_MDX_COMPONENTS;

export function isSafeHref(rawHref: string): boolean {
  const trimmed = rawHref.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith("/") || trimmed.startsWith("#")) {
    return !trimmed.startsWith("//");
  }
  try {
    const parsed = new URL(trimmed);
    return (
      parsed.protocol === "https:" ||
      parsed.protocol === "http:" ||
      parsed.protocol === "mailto:"
    );
  } catch {
    return false;
  }
}

export function extractHeadingText(nodes: readonly PhrasingContent[]): string {
  return nodes
    .map((node) => {
      if ("value" in node && typeof node.value === "string") {
        return node.value;
      }
      if ("children" in node && Array.isArray(node.children)) {
        return extractHeadingText(node.children as PhrasingContent[]);
      }
      return "";
    })
    .join("")
    .trim();
}

export function slugifyHeading(text: string): string {
  const base = text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-");
  return base || "section";
}

export type MdxValidationResult =
  | { ok: true; tree: Root }
  | { ok: false; errors: string[] };

const mdxProcessor = unified()
  .use(remarkParse)
  .use(remarkGfm)
  .use(remarkMdx);

export function validateAndParseMdx(
  source: string,
  options?: { throwOnError?: boolean },
): MdxValidationResult {
  const errors: string[] = [];
  let tree: Root;

  try {
    tree = mdxProcessor.parse(source) as Root;
  } catch (err) {
    errors.push(
      err instanceof Error ? `MDX syntax error: ${err.message}` : "MDX parse error.",
    );
    if (options?.throwOnError) {
      throw new MdxValidationError(errors);
    }
    return { ok: false, errors };
  }

  visit(tree, (node) => {
    const nodeType = node.type as string;

    if (nodeType === "html") {
      errors.push("Raw HTML tags are disallowed in MDX lessons.");
      return;
    }

    if (nodeType === "mdxjsEsm") {
      errors.push("ESM import/export statements are disallowed in MDX lessons.");
      return;
    }

    if (
      nodeType === "mdxFlowExpression" ||
      nodeType === "mdxTextExpression"
    ) {
      errors.push("Arbitrary JavaScript expressions are disallowed in MDX lessons.");
      return;
    }

    if (nodeType === "link") {
      const linkNode = node as Link;
      if (!isSafeHref(linkNode.url)) {
        errors.push(`Blocked unsafe link protocol: "${linkNode.url}".`);
      }
      return;
    }

    if (
      nodeType === "mdxJsxFlowElement" ||
      nodeType === "mdxJsxTextElement"
    ) {
      const jsxNode = node as unknown as MdxJsxElementNode;
      if (!jsxNode.name || !(jsxNode.name in ALLOWED_MDX_COMPONENTS)) {
        errors.push(
          `Component <${jsxNode.name ?? "Fragment"}> is not in the MDX allow-list.`,
        );
        return;
      }

      const allowedProps =
        ALLOWED_MDX_COMPONENTS[jsxNode.name as AllowedMdxComponentName];

      for (const attr of jsxNode.attributes) {
        if (attr.type === "mdxJsxExpressionAttribute") {
          errors.push(
            `Spread expression attributes are disallowed on <${jsxNode.name}>.`,
          );
          continue;
        }
        const propName = attr.name ?? "";
        if (
          propName.toLowerCase().startsWith("on") ||
          propName === "style" ||
          propName === "dangerouslySetInnerHTML"
        ) {
          errors.push(
            `Unsafe attribute "${propName}" is disallowed on <${jsxNode.name}>.`,
          );
          continue;
        }
        if (!(allowedProps as readonly string[]).includes(propName)) {
          errors.push(
            `Attribute "${propName}" is not allowed on <${jsxNode.name}>.`,
          );
          continue;
        }
        if (attr.value !== null && typeof attr.value === "object") {
          errors.push(
            `Dynamic JS expression attribute value for "${propName}" on <${jsxNode.name}> is disallowed; use static string literals.`,
          );
        }
      }
    }
  });

  if (errors.length > 0) {
    if (options?.throwOnError) {
      throw new MdxValidationError(errors);
    }
    return { ok: false, errors };
  }

  return { ok: true, tree };
}

export function extractMdxToc(source: string): TocHeading[] {
  const parsed = validateAndParseMdx(source);
  if (!parsed.ok) return [];

  const seen = new Map<string, number>();
  const headings: TocHeading[] = [];

  visit(parsed.tree, "heading", (node: Heading) => {
    if (node.depth !== 2 && node.depth !== 3) return;
    const text = extractHeadingText(node.children);
    if (!text) return;
    const base = slugifyHeading(text);
    const count = seen.get(base) ?? 0;
    seen.set(base, count + 1);
    const id = count === 0 ? base : `${base}-${count + 1}`;
    headings.push({ id, text, depth: node.depth });
  });

  return headings;
}
