CREATE TABLE "user_code_snippets" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"lesson_id" text,
	"title" text NOT NULL,
	"html" text DEFAULT '' NOT NULL,
	"css" text DEFAULT '' NOT NULL,
	"js" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "user_quiz_attempts" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"lesson_id" text NOT NULL,
	"locale" "bloom_locale" DEFAULT 'en' NOT NULL,
	"score" integer NOT NULL,
	"total_questions" integer NOT NULL,
	"selected_answers" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"passed" boolean DEFAULT false NOT NULL,
	"completed_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "user_code_snippets" ADD CONSTRAINT "user_code_snippets_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_code_snippets" ADD CONSTRAINT "user_code_snippets_lesson_id_lessons_id_fk" FOREIGN KEY ("lesson_id") REFERENCES "public"."lessons"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_quiz_attempts" ADD CONSTRAINT "user_quiz_attempts_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_quiz_attempts" ADD CONSTRAINT "user_quiz_attempts_lesson_id_lessons_id_fk" FOREIGN KEY ("lesson_id") REFERENCES "public"."lessons"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "user_code_snippets_user_updated_idx" ON "user_code_snippets" USING btree ("user_id","updated_at");--> statement-breakpoint
CREATE UNIQUE INDEX "user_quiz_attempts_user_lesson_uq" ON "user_quiz_attempts" USING btree ("user_id","lesson_id");--> statement-breakpoint
CREATE INDEX "user_quiz_attempts_user_completed_idx" ON "user_quiz_attempts" USING btree ("user_id","completed_at");