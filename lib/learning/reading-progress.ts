export const READING_WEIGHT_WITH_QUIZ = 80;
export const QUIZ_WEIGHT = 20;

export interface LessonReadingProgressInput {
  maxReadRatio: number;
  hasQuiz: boolean;
  quizPassed: boolean;
  isCompleted: boolean;
}

/**
 * Computes monotonic lesson reading progress percentage (0-100):
 * - When a lesson has a quiz, reading alone contributes up to 80% and passing
 *   all quiz questions contributes the remaining 20%, so 100% is only reached
 *   once the material has been read through AND the quiz has been passed.
 * - When a lesson has no quiz, reading scroll or completion fills 0-100%.
 */
export function computeLessonReadingPercent({
  maxReadRatio,
  hasQuiz,
  quizPassed,
  isCompleted,
}: LessonReadingProgressInput): number {
  const clampedRead = Math.min(
    1,
    Math.max(0, Number.isFinite(maxReadRatio) ? maxReadRatio : 0),
  );

  if (!hasQuiz) {
    return isCompleted ? 100 : Math.round(clampedRead * 100);
  }

  if (!quizPassed) {
    return Math.round(clampedRead * READING_WEIGHT_WITH_QUIZ);
  }

  if (isCompleted) {
    return 100;
  }

  const readPoints = Math.round(clampedRead * READING_WEIGHT_WITH_QUIZ);
  return Math.min(100, readPoints + QUIZ_WEIGHT);
}
