import { z } from "zod";

export const SANDBOX_SOURCE = "bloomstack-sandbox" as const;
export const DEFAULT_SANDBOX_TIMEOUT_MS = 3000;

export const sandboxConsoleLevelSchema = z.enum([
  "log",
  "info",
  "warn",
  "error",
]);

export type SandboxConsoleLevel = z.infer<typeof sandboxConsoleLevelSchema>;

export const sandboxMessageSchema = z.discriminatedUnion("type", [
  z.object({
    source: z.literal(SANDBOX_SOURCE),
    runId: z.string().min(1),
    type: z.literal("ready"),
  }),
  z.object({
    source: z.literal(SANDBOX_SOURCE),
    runId: z.string().min(1),
    type: z.literal("console"),
    level: sandboxConsoleLevelSchema,
    args: z.array(z.string()).max(32),
  }),
  z.object({
    source: z.literal(SANDBOX_SOURCE),
    runId: z.string().min(1),
    type: z.literal("error"),
    message: z.string(),
    line: z.number().int().nonnegative().optional(),
    column: z.number().int().nonnegative().optional(),
  }),
  z.object({
    source: z.literal(SANDBOX_SOURCE),
    runId: z.string().min(1),
    type: z.literal("done"),
  }),
]);

export type SandboxMessage = z.infer<typeof sandboxMessageSchema>;

export interface SandboxCodePayload {
  runId: string;
  html: string;
  css: string;
  js: string;
}

function escapeClosingTag(source: string, tagName: "script" | "style"): string {
  const pattern = new RegExp(`</${tagName}`, "gi");
  return source.replace(pattern, `<\\/${tagName}`);
}

/**
 * Generates an isolated HTML document for `<iframe sandbox="allow-scripts">`.
 * No `allow-same-origin` is granted, so the iframe receives an opaque `null`
 * origin and cannot read parent cookies, storage, or DOM.
 */
export function buildSandboxSrcDoc({
  runId,
  html,
  css,
  js,
}: SandboxCodePayload): string {
  const safeCss = escapeClosingTag(css, "style");
  const safeJs = escapeClosingTag(js, "script");
  const serializedRunId = JSON.stringify(runId);

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: https:; font-src data:;" />
  <style>
    *, *::before, *::after { box-sizing: border-box; }
    body { margin: 0; padding: 16px; font-family: system-ui, -apple-system, sans-serif; color: #1a1c19; background: #ffffff; }
  </style>
  <style>${safeCss}</style>
</head>
<body>
  ${html}
  <script>
    (function () {
      var RUN_ID = ${serializedRunId};
      var SOURCE = "bloomstack-sandbox";

      function emit(payload) {
        try {
          window.parent.postMessage(Object.assign({ source: SOURCE, runId: RUN_ID }, payload), "*");
        } catch (_) {}
      }

      function formatArg(val) {
        if (typeof val === "string") return val;
        if (val instanceof Error) return val.name + ": " + val.message;
        try {
          return JSON.stringify(val);
        } catch (_) {
          return String(val);
        }
      }

      ["log", "info", "warn", "error"].forEach(function (level) {
        var orig = console[level];
        console[level] = function () {
          var args = Array.prototype.slice.call(arguments).map(formatArg);
          emit({ type: "console", level: level, args: args });
          if (orig) orig.apply(console, arguments);
        };
      });

      window.addEventListener("error", function (event) {
        emit({
          type: "error",
          message: event.message || "Runtime error",
          line: typeof event.lineno === "number" ? event.lineno : undefined,
          column: typeof event.colno === "number" ? event.colno : undefined
        });
      });

      window.addEventListener("unhandledrejection", function (event) {
        var reason = event.reason;
        emit({
          type: "error",
          message: reason instanceof Error ? reason.message : String(reason || "Unhandled promise rejection")
        });
      });

      emit({ type: "ready" });

      try {
        ${safeJs}
      } catch (err) {
        emit({
          type: "error",
          message: err instanceof Error ? (err.name + ": " + err.message) : String(err)
        });
      } finally {
        emit({ type: "done" });
      }
    })();
  </script>
</body>
</html>`;
}

export interface SandboxEventLike {
  origin: string;
  source: MessageEventSource | null;
  data: unknown;
}

/**
 * Validates incoming postMessage events from the sandbox iframe:
 * 1. Origin must be `"null"` (opaque origin enforced by sandbox without allow-same-origin).
 * 2. Event source must match the active iframe's `contentWindow`.
 * 3. Payload must pass Zod schema and match the active `runId`.
 */
export function parseSandboxEvent(
  event: SandboxEventLike,
  options: {
    expectedSource: MessageEventSource | null;
    expectedRunId: string;
  },
): SandboxMessage | null {
  if (event.origin !== "null") return null;
  if (!options.expectedSource || event.source !== options.expectedSource) {
    return null;
  }

  const parsed = sandboxMessageSchema.safeParse(event.data);
  if (!parsed.success) return null;
  if (parsed.data.runId !== options.expectedRunId) return null;

  return parsed.data;
}
