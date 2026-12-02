import type { ContentStatus } from "@/lib/content/workflow";
import type { Locale } from "@/lib/i18n/locales";
import type { Role } from "@/lib/permissions/rbac";
import type {
  AuditLogRecord,
  CategoryRecord,
  CodeExampleRecord,
  DifficultyLevel,
  LearningPathItemRecord,
  LearningPathRecord,
  LessonRecord,
  LessonRevisionRecord,
  LessonTranslationRecord,
  TechnologyRecord,
} from "@/lib/validation/content";

export interface PublishedLessonSummary {
  lesson: LessonRecord;
  translation: LessonTranslationRecord;
  technology: TechnologyRecord;
  category: CategoryRecord;
}

export interface PublishedLessonDetail {
  lesson: LessonRecord | null;
  translation: LessonTranslationRecord | null;
  technology: TechnologyRecord | null;
  category: CategoryRecord | null;
  availableLocales: Locale[];
  codeExamples: CodeExampleRecord[];
}

export interface PublishedLearningPathDetail {
  path: LearningPathRecord;
  steps: PublishedLessonSummary[];
}

export interface AdminLessonItem {
  lesson: LessonRecord;
  translation: LessonTranslationRecord;
  technology: TechnologyRecord;
}

export interface AdminWorkspaceData {
  technologies: TechnologyRecord[];
  categories: CategoryRecord[];
  lessons: LessonRecord[];
  translations: LessonTranslationRecord[];
  codeExamples: CodeExampleRecord[];
  learningPaths: LearningPathRecord[];
  learningPathItems: LearningPathItemRecord[];
}

export interface ActorContext {
  id: string;
  role: Role;
}

export interface CreateLessonDraftInput {
  technologyId: string;
  categoryId: string;
  slug: string;
  difficulty: DifficultyLevel;
  estimatedMinutes: number;
  prerequisites: string[];
  relatedSlugs: string[];
  locale: Locale;
  title: string;
  summary: string;
  mdxBody: string;
  expectedOutput: string;
  note?: string;
}

export interface SaveTranslationDraftInput {
  translationId?: string;
  lessonId?: string;
  locale?: Locale;
  title: string;
  summary: string;
  mdxBody: string;
  expectedOutput: string;
  note?: string;
}

export interface SaveCodeExampleInput {
  id?: string;
  lessonTranslationId: string;
  title: string;
  html: string;
  css: string;
  js: string;
  sortOrder?: number;
}

export interface UpsertLearningPathInput {
  id?: string;
  slug: string;
  locale: Locale;
  status: ContentStatus;
  title: string;
  description: string;
  estimatedMinutes: number;
  lessonIds: string[];
}

export interface TransitionTranslationInput {
  translationId: string;
  toStatus: ContentStatus;
  actorId: string;
  actorRole: Role;
  note?: string;
}

export interface AssignUserRoleInput {
  targetUserId: string;
  role: Role;
}

export interface ContentRepository {
  listPublishedTechnologies(): Promise<TechnologyRecord[]>;
  listPublishedLessons(options: {
    locale: Locale;
    technologySlug?: string;
    includeBody?: boolean;
  }): Promise<PublishedLessonSummary[]>;
  getPublishedLessonBySlug(
    slug: string,
    locale: Locale,
  ): Promise<PublishedLessonDetail>;
  listPublishedPaths(locale: Locale): Promise<PublishedLearningPathDetail[]>;
  listAdminLessons(actorRole: Role): Promise<AdminLessonItem[]>;
  listAdminWorkspaceData(actorRole: Role): Promise<AdminWorkspaceData>;
  createLessonDraft(
    input: CreateLessonDraftInput,
    actor: ActorContext,
  ): Promise<{ lesson: LessonRecord; translation: LessonTranslationRecord }>;
  saveTranslationDraft(
    input: SaveTranslationDraftInput,
    actor: ActorContext,
  ): Promise<LessonTranslationRecord>;
  listTranslationRevisions(
    translationId: string,
    actorRole: Role,
  ): Promise<LessonRevisionRecord[]>;
  saveCodeExample(
    input: SaveCodeExampleInput,
    actor: ActorContext,
  ): Promise<CodeExampleRecord>;
  upsertLearningPath(
    input: UpsertLearningPathInput,
    actor: ActorContext,
  ): Promise<LearningPathRecord>;
  transitionTranslationStatus(
    input: TransitionTranslationInput,
  ): Promise<LessonTranslationRecord>;
  assignUserRole(
    input: AssignUserRoleInput,
    actor: ActorContext,
  ): Promise<void>;
  listAuditLogs(actorRole: Role): Promise<AuditLogRecord[]>;
}
