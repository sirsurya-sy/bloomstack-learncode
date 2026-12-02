import { getDb } from "@/db";
import { getServerEnv } from "@/lib/env";

import type { ContentRepository } from "./content-repository";
import { PostgresContentRepository } from "./postgres-content-repository";
import { SeedContentRepository } from "./seed-content-repository";

const globalForRepo = globalThis as unknown as {
  __bloomstackSeedRepo?: SeedContentRepository;
};

export function getContentRepository(): ContentRepository {
  const env = getServerEnv();

  if (env.CONTENT_SOURCE === "postgres") {
    return new PostgresContentRepository(getDb());
  }

  if (env.NODE_ENV === "production") {
    throw new Error(
      "Refusing to initialize SeedContentRepository in production.",
    );
  }

  if (!globalForRepo.__bloomstackSeedRepo) {
    globalForRepo.__bloomstackSeedRepo = new SeedContentRepository();
  }
  return globalForRepo.__bloomstackSeedRepo;
}

export type {
  ActorContext,
  AdminLessonItem,
  AdminWorkspaceData,
  AssignUserRoleInput,
  ContentRepository,
  CreateLessonDraftInput,
  PublishedLearningPathDetail,
  PublishedLessonDetail,
  PublishedLessonSummary,
  SaveCodeExampleInput,
  SaveTranslationDraftInput,
  TransitionTranslationInput,
  UpsertLearningPathInput,
} from "./content-repository";
