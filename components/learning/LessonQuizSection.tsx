"use client";

import { useEffect, useState } from "react";

import { M3Button, M3Card, M3Icon, M3Snackbar } from "@/components/m3";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import type { Locale } from "@/lib/i18n/locales";
import type {
  GradedLessonQuizResult,
  GradedQuizQuestionResult,
  LessonQuizView,
} from "@/lib/learning/lesson-quizzes";
import type { UserQuizAttemptRecord } from "@/lib/validation/progress";

import { useLearnerSession } from "./LearnerSessionProvider";

export interface LessonQuizSectionProps {
  quiz: LessonQuizView;
  lessonId: string;
  locale: Locale;
  loginHref: string;
  labels: Dictionary["lessonQuiz"];
  dismissLabel: string;
}

function gradeLocallyForGuest(
  quiz: LessonQuizView,
  answers: Record<string, number>,
): GradedLessonQuizResult {
  let score = 0;
  const sanitizedAnswers: Record<string, number> = {};
  const results: GradedQuizQuestionResult[] = quiz.questions.map((qItem) => {
    const selected = answers[qItem.id];
    const valid =
      typeof selected === "number" &&
      selected >= 0 &&
      selected < qItem.options.length
        ? selected
        : null;
    if (valid !== null) sanitizedAnswers[qItem.id] = valid;
    const correct = valid === qItem.correctIndex;
    if (correct) score += 1;
    return {
      questionId: qItem.id,
      selectedIndex: valid,
      correctIndex: qItem.correctIndex,
      correct,
      explanation: qItem.explanation,
    };
  });

  return {
    lessonId: quiz.lessonId,
    score,
    totalQuestions: quiz.questions.length,
    passThreshold: quiz.passThreshold,
    passed: score >= quiz.passThreshold,
    sanitizedAnswers,
    results,
  };
}

export function LessonQuizSection({
  quiz,
  lessonId,
  locale,
  loginHref,
  labels,
  dismissLabel,
}: LessonQuizSectionProps) {
  const {
    user,
    loading: sessionLoading,
    snapshotReady,
    quizByLessonId,
    setLessonQuizLocal,
    setGuestQuizPassedLocal,
  } = useLearnerSession();

  const cachedAttempt = quizByLessonId[lessonId] ?? null;

  const [retaking, setRetaking] = useState(false);
  const [draftAnswers, setDraftAnswers] = useState<Record<string, number>>({});
  const [localGraded, setLocalGraded] = useState<GradedLessonQuizResult | null>(
    null,
  );
  const [validationError, setValidationError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [snackbarMessage, setSnackbarMessage] = useState<string | null>(null);

  const cachedGraded =
    user && !retaking && cachedAttempt
      ? gradeLocallyForGuest(quiz, cachedAttempt.selectedAnswers ?? {})
      : null;
  const graded = localGraded ?? cachedGraded;
  const answers = cachedGraded
    ? (cachedAttempt?.selectedAnswers ?? {})
    : draftAnswers;

  useEffect(() => {
    if (sessionLoading || !user || retaking || cachedAttempt || snapshotReady) {
      return;
    }
    let active = true;

    fetch(`/api/quizzes?lessonId=${encodeURIComponent(lessonId)}`, {
      method: "GET",
      cache: "no-store",
    })
      .then((res) => (res.ok ? res.json() : { attempt: null }))
      .then((data: { attempt?: UserQuizAttemptRecord | null }) => {
        if (!active || !data.attempt) return;
        setLessonQuizLocal(lessonId, data.attempt);
      })
      .catch(() => {
        // Keep quiz usable interactively even if prefetch fails.
      });

    return () => {
      active = false;
    };
  }, [
    cachedAttempt,
    lessonId,
    retaking,
    sessionLoading,
    setLessonQuizLocal,
    snapshotReady,
    user,
  ]);

  function handleSelectOption(questionId: string, optionIndex: number) {
    if (graded) return;
    setValidationError(null);
    setDraftAnswers((prev) => ({ ...prev, [questionId]: optionIndex }));
  }

  function handleRetake() {
    setRetaking(true);
    setDraftAnswers({});
    setLocalGraded(null);
    setValidationError(null);
  }

  async function handleSubmit(overrideAnswers?: Record<string, number>) {
    const activeAnswers = overrideAnswers ?? answers;
    const allAnswered = quiz.questions.every(
      (item) => typeof activeAnswers[item.id] === "number",
    );
    if (!allAnswered) {
      setValidationError(labels.selectAllError);
      return;
    }

    setValidationError(null);

    if (!user) {
      const guestGraded = gradeLocallyForGuest(quiz, activeAnswers);
      setLocalGraded(guestGraded);
      setGuestQuizPassedLocal(
        lessonId,
        guestGraded.passed && guestGraded.score >= guestGraded.totalQuestions,
      );
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch("/api/quizzes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lessonId, locale, answers: activeAnswers }),
      });

      if (!response.ok) {
        setValidationError(labels.saveError);
        return;
      }

      const data = (await response.json()) as {
        attempt?: UserQuizAttemptRecord;
        grading?: {
          score: number;
          totalQuestions: number;
          passThreshold: number;
          passed: boolean;
          results: GradedQuizQuestionResult[];
        };
      };

      if (data.attempt) {
        setLessonQuizLocal(lessonId, data.attempt);
      }

      if (data.grading) {
        setRetaking(false);
        setLocalGraded({
          lessonId,
          score: data.grading.score,
          totalQuestions: data.grading.totalQuestions,
          passThreshold: data.grading.passThreshold,
          passed: data.grading.passed,
          sanitizedAnswers: activeAnswers,
          results: data.grading.results,
        });
        setSnackbarMessage(labels.savedSuccessToast);
      }
    } catch {
      setValidationError(labels.saveError);
    } finally {
      setSubmitting(false);
    }
  }

  const resultByQuestionId = new Map(
    graded?.results.map((r) => [r.questionId, r]) ?? [],
  );

  return (
    <section
      id="lesson-quiz-section"
      aria-labelledby="lesson-quiz-heading"
      data-testid="lesson-quiz-section"
    >
      <M3Card variant="outlined" className="space-y-5 p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-[var(--md-sys-color-primary)]">
              <M3Icon name="fact_check" />
              <span className="md-typescale-label-large font-semibold tracking-wide uppercase">
                {labels.eyebrow}
              </span>
            </div>
            <h2
              id="lesson-quiz-heading"
              className="md-typescale-title-large font-semibold text-[var(--md-sys-color-on-surface)]"
            >
              {labels.title}
            </h2>
            <p className="md-typescale-body-medium text-[var(--md-sys-color-on-surface-variant)]">
              {labels.subtitle}
            </p>
          </div>

          {graded ? (
            <div
              data-testid="lesson-quiz-result-badge"
              className={`inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-sm font-semibold ${
                graded.passed
                  ? "bg-[var(--md-sys-color-secondary-container)] text-[var(--md-sys-color-on-secondary-container)]"
                  : "bg-[var(--md-sys-color-error-container)] text-[var(--md-sys-color-on-error-container)]"
              }`}
            >
              <M3Icon name={graded.passed ? "check_circle" : "info"} className="text-[18px]" />
              <span>
                {labels.scoreLabel}: {graded.score}/{graded.totalQuestions} ·{" "}
                {graded.passed ? labels.passedBadge : labels.reviewBadge}
              </span>
            </div>
          ) : null}
        </div>

        <ol className="space-y-5">
          {quiz.questions.map((question, qIndex) => {
            const feedback = resultByQuestionId.get(question.id);
            const selectedOption = answers[question.id];

            return (
              <li
                key={question.id}
                className="space-y-3 rounded-2xl border border-[var(--md-sys-color-outline-variant)] bg-[var(--md-sys-color-surface-container-lowest)] p-4"
              >
                <p className="md-typescale-title-small font-semibold text-[var(--md-sys-color-on-surface)]">
                  {qIndex + 1}. {question.prompt}
                </p>

                <div role="radiogroup" aria-label={question.prompt} className="space-y-2">
                  {question.options.map((optionText, optIndex) => {
                    const isSelected = selectedOption === optIndex;
                    const isCorrectOption = feedback?.correctIndex === optIndex;
                    const isWrongSelected =
                      feedback && isSelected && !feedback.correct;

                    return (
                      <label
                        key={`${question.id}-${optIndex}`}
                        className={`flex cursor-pointer items-start gap-3 rounded-xl border px-3.5 py-2.5 text-sm transition-colors ${
                          feedback
                            ? isCorrectOption
                              ? "border-[var(--md-sys-color-primary)] bg-[var(--md-sys-color-primary-container)]/35 font-medium text-[var(--md-sys-color-on-surface)]"
                              : isWrongSelected
                                ? "border-[var(--md-sys-color-error)] bg-[var(--md-sys-color-error-container)]/35 text-[var(--md-sys-color-on-surface)]"
                                : "border-[var(--md-sys-color-outline-variant)] text-[var(--md-sys-color-on-surface-variant)]"
                            : isSelected
                              ? "border-[var(--md-sys-color-primary)] bg-[var(--md-sys-color-secondary-container)]/40 font-medium text-[var(--md-sys-color-on-surface)]"
                              : "border-[var(--md-sys-color-outline-variant)] text-[var(--md-sys-color-on-surface)] hover:bg-[var(--md-sys-color-surface-container-low)]"
                        }`}
                      >
                        <input
                          type="radio"
                          name={`quiz-${question.id}`}
                          value={optIndex}
                          checked={isSelected}
                          disabled={Boolean(graded)}
                          onChange={() => handleSelectOption(question.id, optIndex)}
                          onKeyDown={(e) => {
                            if (e.key !== "Enter") return;
                            e.preventDefault();
                            if (graded) {
                              handleRetake();
                              return;
                            }
                            const nextAnswers = {
                              ...answers,
                              [question.id]: optIndex,
                            };
                            setValidationError(null);
                            setDraftAnswers(nextAnswers);
                            void handleSubmit(nextAnswers);
                          }}
                          className="mt-1 h-4 w-4 shrink-0 accent-[var(--md-sys-color-primary)]"
                        />
                        <span className="min-w-0 flex-1 break-words">{optionText}</span>
                      </label>
                    );
                  })}
                </div>

                {feedback ? (
                  <p className="md-typescale-body-small rounded-xl bg-[var(--md-sys-color-surface-container)] px-3 py-2 text-[var(--md-sys-color-on-surface-variant)]">
                    {feedback.explanation}
                  </p>
                ) : null}
              </li>
            );
          })}
        </ol>

        {validationError ? (
          <p
            role="alert"
            className="text-sm font-medium text-[var(--md-sys-color-error)]"
          >
            {validationError}
          </p>
        ) : null}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          {!sessionLoading && !user ? (
            <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--md-sys-color-on-surface-variant)]">
              <span>{labels.signInToSaveHint}</span>
              <M3Button variant="text" href={loginHref} leadingIcon="login">
                {labels.signInCta}
              </M3Button>
            </div>
          ) : (
            <div />
          )}

          {graded ? (
            <M3Button
              variant="outlined"
              leadingIcon="restart_alt"
              onClick={handleRetake}
            >
              {labels.retakeQuiz}
            </M3Button>
          ) : (
            <M3Button
              variant="filled"
              leadingIcon="task_alt"
              disabled={submitting}
              onClick={() => void handleSubmit()}
            >
              {user ? labels.submitQuiz : labels.checkAnswers}
            </M3Button>
          )}
        </div>
      </M3Card>

      <M3Snackbar
        open={Boolean(snackbarMessage)}
        message={snackbarMessage ?? ""}
        closeAriaLabel={dismissLabel}
        onClose={() => setSnackbarMessage(null)}
      />
    </section>
  );
}
