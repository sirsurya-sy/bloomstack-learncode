import { sql } from "drizzle-orm";
import { NextResponse } from "next/server";

import { getDb } from "@/db";
import { getServerEnv } from "@/lib/env";
import { logger } from "@/lib/observability/logger";

export const dynamic = "force-dynamic";

export async function GET(): Promise<Response> {
  const timestamp = new Date().toISOString();

  let env: ReturnType<typeof getServerEnv>;
  try {
    env = getServerEnv();
  } catch (error) {
    logger.error("health.env_invalid", { error });
    return NextResponse.json(
      {
        status: "error",
        message: "Server environment validation failed.",
        timestamp,
      },
      { status: 500 },
    );
  }

  let database: "skipped" | "ok" | "error" = "skipped";
  if (env.CONTENT_SOURCE === "postgres") {
    try {
      await getDb().execute(sql`select 1`);
      database = "ok";
    } catch (error) {
      database = "error";
      logger.error("health.database_ping_failed", {
        contentSource: env.CONTENT_SOURCE,
        error,
      });
      return NextResponse.json(
        {
          status: "degraded",
          contentSource: env.CONTENT_SOURCE,
          authMode: env.AUTH_MODE,
          database,
          timestamp,
        },
        { status: 503 },
      );
    }
  }

  return NextResponse.json(
    {
      status: "ok",
      contentSource: env.CONTENT_SOURCE,
      authMode: env.AUTH_MODE,
      database,
      timestamp,
    },
    { status: 200 },
  );
}
