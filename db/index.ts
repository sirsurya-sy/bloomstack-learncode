import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";

import * as schema from "@/db/schema";
import { getServerEnv } from "@/lib/env";

export type BloomDatabase = PostgresJsDatabase<typeof schema>;

const globalForDb = globalThis as unknown as {
  __bloomstackSql?: ReturnType<typeof postgres>;
  __bloomstackDb?: BloomDatabase;
};

export function getDb(): BloomDatabase {
  if (globalForDb.__bloomstackDb) return globalForDb.__bloomstackDb;

  const env = getServerEnv();
  if (!env.DATABASE_URL) {
    throw new Error(
      "DATABASE_URL is not configured. Set CONTENT_SOURCE=seed for local Phase 1-2 dev or provide DATABASE_URL.",
    );
  }

  const isBuildPhase = process.env.NEXT_PHASE === "phase-production-build";
  const client =
    globalForDb.__bloomstackSql ??
    postgres(env.DATABASE_URL, {
      // Respect Supabase Session Pooler ceiling (15 clients) across 11 build workers or lambdas.
      max: isBuildPhase ? 1 : 5,
      idle_timeout: 15,
      connect_timeout: 10,
      prepare: false,
    });
  globalForDb.__bloomstackSql = client;

  const db = drizzle(client, { schema });
  globalForDb.__bloomstackDb = db;
  return db;
}
