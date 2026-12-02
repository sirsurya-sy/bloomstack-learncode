import { describe, expect, it } from "vitest";

import {
  buildSandboxSrcDoc,
  parseSandboxEvent,
  sandboxMessageSchema,
} from "@/lib/playground/protocol";

describe("isolated playground sandbox protocol", () => {
  it("builds srcDoc HTML that escapes closing script/style tags and forbids same-origin access", () => {
    const html = buildSandboxSrcDoc({
      runId: "run-123",
      html: "<h1>Hello</h1>",
      css: "h1 { color: green; }</style><script>alert(1)</script>",
      js: "console.log('</script>');",
    });

    expect(html).toContain("Content-Security-Policy");
    expect(html).toContain("run-123");
    expect(html).not.toContain("console.log('</script>')");
    expect(html).toContain("<\\/script>");
    expect(html).toContain("<\\/style>");
  });

  it("validates structured console, error, and done payloads with Zod", () => {
    const valid = sandboxMessageSchema.safeParse({
      source: "bloomstack-sandbox",
      runId: "run-1",
      type: "console",
      level: "log",
      args: ["Count:", "42"],
    });
    expect(valid.success).toBe(true);

    const invalid = sandboxMessageSchema.safeParse({
      source: "other-origin",
      runId: "run-1",
      type: "console",
      level: "hacked",
    });
    expect(invalid.success).toBe(false);
  });

  it("rejects postMessage events from mismatched source, non-opaque origin, or stale runId", () => {
    const fakeWindow = {} as Window;
    const otherWindow = {} as Window;

    const validResult = parseSandboxEvent(
      {
        origin: "null",
        source: fakeWindow,
        data: {
          source: "bloomstack-sandbox",
          runId: "run-active",
          type: "error",
          message: "ReferenceError: x is not defined",
          line: 2,
        },
      },
      { expectedSource: fakeWindow, expectedRunId: "run-active" },
    );
    expect(validResult).toEqual({
      source: "bloomstack-sandbox",
      runId: "run-active",
      type: "error",
      message: "ReferenceError: x is not defined",
      line: 2,
    });

    expect(
      parseSandboxEvent(
        {
          origin: "http://localhost:3000",
          source: fakeWindow,
          data: { source: "bloomstack-sandbox", runId: "run-active", type: "done" },
        },
        { expectedSource: fakeWindow, expectedRunId: "run-active" },
      ),
    ).toBeNull();

    expect(
      parseSandboxEvent(
        {
          origin: "null",
          source: otherWindow,
          data: { source: "bloomstack-sandbox", runId: "run-active", type: "done" },
        },
        { expectedSource: fakeWindow, expectedRunId: "run-active" },
      ),
    ).toBeNull();

    expect(
      parseSandboxEvent(
        {
          origin: "null",
          source: fakeWindow,
          data: { source: "bloomstack-sandbox", runId: "stale-run", type: "done" },
        },
        { expectedSource: fakeWindow, expectedRunId: "run-active" },
      ),
    ).toBeNull();
  });
});
