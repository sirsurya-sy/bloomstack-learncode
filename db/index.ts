import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";

import * as schema from "@/db/schema";
import { getServerEnv } from "@/lib/env";

export type BloomDatabase = PostgresJsDatabase<typeof schema>;

let cachedDb: BloomDatabase | null = null;

export function getDb(): BloomDatabase {
  if (cachedDb) return cachedDb;

  const env = getServerEnv();
  if (!env.DATABASE_URL) {
    throw new Error(
      "DATABASE_URL is not configured. Set CONTENT_SOURCE=seed for local Phase 1-2 dev or provide DATABASE_URL.",
    );
  }

  const client = postgres(env.DATABASE_URL, { max: 10 });
  cachedDb = drizzle(client, { schema });
  return cachedDb;
}
