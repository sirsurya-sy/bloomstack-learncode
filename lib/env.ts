import { z } from "zod";

const emptyToUndefined = (value: unknown) =>
  typeof value === "string" && value.trim() === "" ? undefined : value;

const envSchema = z
  .object({
    NODE_ENV: z
      .enum(["development", "test", "production"])
      .default("development"),
    NEXT_PUBLIC_APP_URL: z.preprocess(
      emptyToUndefined,
      z.url().default("http://localhost:3000"),
    ),
    CONTENT_SOURCE: z.preprocess(
      emptyToUndefined,
      z.enum(["seed", "postgres"]).default("seed"),
    ),
    AUTH_MODE: z.preprocess(
      emptyToUndefined,
      z.enum(["local-dev", "supabase"]).default("local-dev"),
    ),
    DATABASE_URL: z.preprocess(emptyToUndefined, z.string().min(1).optional()),
    NEXT_PUBLIC_SUPABASE_URL: z.preprocess(
      emptyToUndefined,
      z.url().optional(),
    ),
    NEXT_PUBLIC_SUPABASE_ANON_KEY: z.preprocess(
      emptyToUndefined,
      z.string().min(1).optional(),
    ),
    SUPABASE_SERVICE_ROLE_KEY: z.preprocess(
      emptyToUndefined,
      z.string().min(1).optional(),
    ),
  })
  .superRefine((env, ctx) => {
    if (env.NODE_ENV === "production") {
      if (env.CONTENT_SOURCE !== "postgres") {
        ctx.addIssue({
          code: "custom",
          path: ["CONTENT_SOURCE"],
          message:
            'CONTENT_SOURCE="seed" is prohibited in production; set CONTENT_SOURCE="postgres".',
        });
      }
      if (env.AUTH_MODE !== "supabase") {
        ctx.addIssue({
          code: "custom",
          path: ["AUTH_MODE"],
          message:
            'AUTH_MODE="local-dev" is prohibited in production; set AUTH_MODE="supabase".',
        });
      }
    }

    if (env.CONTENT_SOURCE === "postgres" && !env.DATABASE_URL) {
      ctx.addIssue({
        code: "custom",
        path: ["DATABASE_URL"],
        message: "DATABASE_URL is required when CONTENT_SOURCE is postgres.",
      });
    }

    if (
      env.AUTH_MODE === "supabase" &&
      (!env.NEXT_PUBLIC_SUPABASE_URL || !env.NEXT_PUBLIC_SUPABASE_ANON_KEY)
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["NEXT_PUBLIC_SUPABASE_URL"],
        message:
          "NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY are required when AUTH_MODE is supabase.",
      });
    }
  });

export type ServerEnv = z.infer<typeof envSchema>;

export function parseEnv(
  rawEnv: Record<string, string | undefined>,
): ServerEnv {
  const result = envSchema.safeParse(rawEnv);
  if (!result.success) {
    const details = result.error.issues
      .map((issue) => `${issue.path.join(".") || "env"}: ${issue.message}`)
      .join("; ");
    throw new Error(`Invalid environment configuration: ${details}`);
  }
  return result.data;
}

let cachedEnv: ServerEnv | null = null;

export function getServerEnv(): ServerEnv {
  if (!cachedEnv) {
    cachedEnv = parseEnv(process.env);
  }
  return cachedEnv;
}
