import { pathToFileURL } from "node:url";

import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";

import * as schema from "@/db/schema";
import { createValidatedSeedDataset } from "@/db/seed/data";
import { getServerEnv } from "@/lib/env";
import { logger } from "@/lib/observability/logger";
import {
  hasPermission,
  isRole,
  permissions,
  roles,
  type Role,
} from "@/lib/permissions/rbac";

const ROLE_DESCRIPTIONS: Record<(typeof roles)[number], string> = {
  guest: "Anonymous public visitor reading published learning content.",
  user: "Authenticated learner interacting with lessons and playground.",
  editor: "Creates lesson drafts, edits translations, and submits for review.",
  reviewer: "Reviews submitted content and requests editorial changes.",
  admin: "Publishes/archives curriculum, manages media, and reads audit logs.",
  super_admin: "Full editorial privileges plus role assignment control.",
};

export async function seedPostgresDatabase(databaseUrl: string): Promise<{
  lessonCount: number;
  translationCount: number;
  pathCount: number;
}> {
  const dataset = createValidatedSeedDataset();
  const client = postgres(databaseUrl, { max: 1 });
  const db = drizzle(client, { schema });

  try {
    await db.transaction(async (tx) => {
      for (const role of roles) {
        await tx
          .insert(schema.roles)
          .values({ id: role, description: ROLE_DESCRIPTIONS[role] })
          .onConflictDoUpdate({
            target: schema.roles.id,
            set: { description: ROLE_DESCRIPTIONS[role] },
          });
      }

      for (const permission of permissions) {
        await tx
          .insert(schema.permissions)
          .values({ id: permission, description: permission })
          .onConflictDoNothing();
      }

      for (const role of roles) {
        for (const permission of permissions) {
          if (hasPermission(role, permission)) {
            await tx
              .insert(schema.rolePermissions)
              .values({ roleId: role, permissionId: permission })
              .onConflictDoNothing();
          }
        }
      }

      for (const tech of dataset.technologies) {
        await tx
          .insert(schema.technologies)
          .values(tech)
          .onConflictDoUpdate({
            target: schema.technologies.id,
            set: {
              slug: tech.slug,
              name: tech.name,
              descriptionEn: tech.descriptionEn,
              descriptionId: tech.descriptionId,
              iconAsset: tech.iconAsset,
              sortOrder: tech.sortOrder,
            },
          });
      }

      for (const category of dataset.categories) {
        await tx
          .insert(schema.categories)
          .values(category)
          .onConflictDoUpdate({
            target: schema.categories.id,
            set: {
              technologyId: category.technologyId,
              slug: category.slug,
              nameEn: category.nameEn,
              nameId: category.nameId,
              sortOrder: category.sortOrder,
            },
          });
      }

      for (const lesson of dataset.lessons) {
        await tx
          .insert(schema.lessons)
          .values(lesson)
          .onConflictDoUpdate({
            target: schema.lessons.id,
            set: {
              technologyId: lesson.technologyId,
              categoryId: lesson.categoryId,
              slug: lesson.slug,
              difficulty: lesson.difficulty,
              estimatedMinutes: lesson.estimatedMinutes,
              prerequisites: lesson.prerequisites,
              relatedSlugs: lesson.relatedSlugs,
              sortOrder: lesson.sortOrder,
            },
          });
      }

      for (const tr of dataset.lessonTranslations) {
        await tx
          .insert(schema.lessonTranslations)
          .values({
            ...tr,
            updatedAt: new Date(tr.updatedAt),
            publishedAt: tr.publishedAt ? new Date(tr.publishedAt) : null,
          })
          .onConflictDoUpdate({
            target: schema.lessonTranslations.id,
            set: {
              lessonId: tr.lessonId,
              locale: tr.locale,
              status: tr.status,
              title: tr.title,
              summary: tr.summary,
              mdxBody: tr.mdxBody,
              expectedOutput: tr.expectedOutput,
              updatedAt: new Date(tr.updatedAt),
              publishedAt: tr.publishedAt ? new Date(tr.publishedAt) : null,
            },
          });
      }

      for (const rev of dataset.lessonRevisions) {
        await tx
          .insert(schema.lessonRevisions)
          .values({
            ...rev,
            createdAt: new Date(rev.createdAt),
          })
          .onConflictDoNothing();
      }

      for (const example of dataset.codeExamples) {
        await tx
          .insert(schema.codeExamples)
          .values(example)
          .onConflictDoUpdate({
            target: schema.codeExamples.id,
            set: {
              lessonTranslationId: example.lessonTranslationId,
              title: example.title,
              html: example.html,
              css: example.css,
              js: example.js,
              sortOrder: example.sortOrder,
            },
          });
      }

      for (const pathRecord of dataset.learningPaths) {
        await tx
          .insert(schema.learningPaths)
          .values(pathRecord)
          .onConflictDoUpdate({
            target: schema.learningPaths.id,
            set: {
              slug: pathRecord.slug,
              locale: pathRecord.locale,
              status: pathRecord.status,
              title: pathRecord.title,
              description: pathRecord.description,
              estimatedMinutes: pathRecord.estimatedMinutes,
            },
          });
      }

      for (const item of dataset.learningPathItems) {
        await tx
          .insert(schema.learningPathItems)
          .values(item)
          .onConflictDoUpdate({
            target: schema.learningPathItems.id,
            set: {
              pathId: item.pathId,
              lessonId: item.lessonId,
              stepOrder: item.stepOrder,
            },
          });
      }

      for (const audit of dataset.auditLogs) {
        const actorRole: Role = isRole(audit.actorRole)
          ? audit.actorRole
          : "admin";
        await tx
          .insert(schema.auditLogs)
          .values({
            ...audit,
            actorRole,
            createdAt: new Date(audit.createdAt),
          })
          .onConflictDoNothing();
      }
    });

    return {
      lessonCount: dataset.lessons.length,
      translationCount: dataset.lessonTranslations.length,
      pathCount: dataset.learningPaths.length,
    };
  } finally {
    await client.end({ timeout: 5 });
  }
}

async function runCli(): Promise<void> {
  const env = getServerEnv();
  if (!env.DATABASE_URL) {
    throw new Error(
      "DATABASE_URL is required to run db/seed/seed-postgres.ts.",
    );
  }
  const summary = await seedPostgresDatabase(env.DATABASE_URL);
  logger.info("db.seed.completed", summary);
}

const isEntrypoint =
  typeof process !== "undefined" &&
  Boolean(process.argv[1]) &&
  import.meta.url === pathToFileURL(process.argv[1]).href;

if (isEntrypoint) {
  runCli().catch((error) => {
    logger.error("db.seed.failed", { error });
    process.exitCode = 1;
  });
}
