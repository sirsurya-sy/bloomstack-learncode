import { describe, expect, it } from "vitest";

import { parseEnv } from "@/lib/env";

describe("server environment validation", () => {
  it("allows seed and local-dev defaults outside production", () => {
    const parsed = parseEnv({
      NODE_ENV: "development",
      NEXT_PUBLIC_APP_URL: "http://localhost:3000",
    });

    expect(parsed.CONTENT_SOURCE).toBe("seed");
    expect(parsed.AUTH_MODE).toBe("local-dev");
    expect(parsed.NEXT_PUBLIC_APP_URL).toBe("http://localhost:3000");
  });

  it("requires DATABASE_URL when CONTENT_SOURCE is postgres", () => {
    expect(() =>
      parseEnv({
        NODE_ENV: "development",
        NEXT_PUBLIC_APP_URL: "http://localhost:3000",
        CONTENT_SOURCE: "postgres",
      }),
    ).toThrow(/DATABASE_URL/);
  });

  it("rejects seed and local-dev fallbacks in production", () => {
    expect(() =>
      parseEnv({
        NODE_ENV: "production",
        NEXT_PUBLIC_APP_URL: "https://bloomstack.example.com",
        CONTENT_SOURCE: "seed",
        AUTH_MODE: "local-dev",
      }),
    ).toThrow(/production/i);
  });

  it("requires Supabase and Postgres credentials in production", () => {
    const parsed = parseEnv({
      NODE_ENV: "production",
      NEXT_PUBLIC_APP_URL: "https://bloomstack.example.com",
      CONTENT_SOURCE: "postgres",
      AUTH_MODE: "supabase",
      DATABASE_URL: "postgresql://user:pass@localhost:5432/bloomstack",
      NEXT_PUBLIC_SUPABASE_URL: "https://project.supabase.co",
      NEXT_PUBLIC_SUPABASE_ANON_KEY: "anon-key-placeholder",
    });

    expect(parsed.CONTENT_SOURCE).toBe("postgres");
    expect(parsed.AUTH_MODE).toBe("supabase");
  });
});
