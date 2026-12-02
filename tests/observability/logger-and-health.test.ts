import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { GET } from "@/app/api/health/route";
import { formatStructuredLog, redactForLog } from "@/lib/observability/logger";

describe("structured logging redaction and health endpoint (Task 15)", () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    process.env = { ...originalEnv };
  });

  it("redacts secrets, tokens, cookies, and Postgres credentials from log output", () => {
    const redacted = redactForLog({
      password: "super-secret-password",
      accessToken: "tok_12345",
      nested: {
        authorization: "Bearer jwt-xyz",
        serviceRoleKey: "srk_abc",
        database_url: "postgresql://postgres:myPass123@db.example.com:5432/app",
      },
      message: "Failed connecting to postgresql://user:topsecret@host:5432/db",
      safeField: "public-value",
    }) as Record<string, unknown>;

    expect(redacted.password).toBe("[REDACTED]");
    expect(redacted.accessToken).toBe("[REDACTED]");
    expect(
      (redacted.nested as Record<string, unknown>).authorization,
    ).toBe("[REDACTED]");
    expect(
      (redacted.nested as Record<string, unknown>).serviceRoleKey,
    ).toBe("[REDACTED]");
    expect(
      (redacted.nested as Record<string, unknown>).database_url,
    ).toBe("[REDACTED]");
    expect(redacted.message).toBe(
      "Failed connecting to postgresql://user:[REDACTED]@host:5432/db",
    );
    expect(redacted.safeField).toBe("public-value");

    const jsonLine = formatStructuredLog("info", "health.check", {
      cookie: "bloom_dev_session=secret",
      route: "/api/health",
    });
    const parsed = JSON.parse(jsonLine) as Record<string, unknown>;
    expect(parsed.level).toBe("info");
    expect(parsed.event).toBe("health.check");
    expect(parsed.cookie).toBe("[REDACTED]");
    expect(parsed.route).toBe("/api/health");
  });

  it("returns 200 ok in local seed mode with database skipped", async () => {
    vi.stubEnv("NODE_ENV", "test");
    vi.stubEnv("CONTENT_SOURCE", "seed");
    vi.stubEnv("AUTH_MODE", "local-dev");

    const response = await GET();
    expect(response.status).toBe(200);

    const body = (await response.json()) as Record<string, unknown>;
    expect(body.status).toBe("ok");
    expect(body.contentSource).toBe("seed");
    expect(body.authMode).toBe("local-dev");
    expect(body.database).toBe("skipped");
  });
});
