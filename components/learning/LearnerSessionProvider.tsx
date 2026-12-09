"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

import type { AuthUser } from "@/lib/auth/types";
import type { Locale } from "@/lib/i18n/locales";
import type { UserQuizAttemptRecord } from "@/lib/validation/progress";

export type LessonProgressStatus = "not_started" | "in_progress" | "completed";

interface LearnerSnapshotResponse {
  user?: AuthUser | null;
  progressByLessonId?: Record<string, LessonProgressStatus>;
  bookmarkedLessonIds?: string[];
  quizByLessonId?: Record<string, UserQuizAttemptRecord>;
}

export interface LearnerSessionContextValue {
  user: AuthUser | null;
  loading: boolean;
  snapshotReady: boolean;
  progressByLessonId: Record<string, LessonProgressStatus>;
  bookmarkedByLessonId: Record<string, boolean>;
  quizByLessonId: Record<string, UserQuizAttemptRecord>;
  guestQuizPassedByLessonId: Record<string, boolean>;
  refreshSession: () => Promise<void>;
  setLessonProgressLocal: (lessonId: string, status: LessonProgressStatus) => void;
  setLessonBookmarkLocal: (lessonId: string, bookmarked: boolean) => void;
  setLessonQuizLocal: (lessonId: string, attempt: UserQuizAttemptRecord) => void;
  setGuestQuizPassedLocal: (lessonId: string, passed: boolean) => void;
  markLessonVisitedOnce: (lessonId: string, locale: Locale) => void;
}

const LearnerSessionContext = createContext<LearnerSessionContextValue>({
  user: null,
  loading: false,
  snapshotReady: false,
  progressByLessonId: {},
  bookmarkedByLessonId: {},
  quizByLessonId: {},
  guestQuizPassedByLessonId: {},
  refreshSession: async () => {},
  setLessonProgressLocal: () => {},
  setLessonBookmarkLocal: () => {},
  setLessonQuizLocal: () => {},
  setGuestQuizPassedLocal: () => {},
  markLessonVisitedOnce: () => {},
});

function buildBookmarkMap(ids: readonly string[] | undefined): Record<string, boolean> {
  const map: Record<string, boolean> = {};
  if (!ids) return map;
  for (const id of ids) {
    map[id] = true;
  }
  return map;
}

/**
 * Provides client-side learner session, progress map, bookmarks, and quiz
 * attempts loaded via one snapshot request so /learn, lessons, and paths
 * render accurate state immediately across route transitions while keeping
 * public layouts SSG/ISR compatible.
 */
export function LearnerSessionProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [snapshotReady, setSnapshotReady] = useState(false);
  const [progressByLessonId, setProgressByLessonId] = useState<
    Record<string, LessonProgressStatus>
  >({});
  const [bookmarkedByLessonId, setBookmarkedByLessonId] = useState<
    Record<string, boolean>
  >({});
  const [quizByLessonId, setQuizByLessonId] = useState<
    Record<string, UserQuizAttemptRecord>
  >({});
  const [guestQuizPassedByLessonId, setGuestQuizPassedByLessonId] = useState<
    Record<string, boolean>
  >({});

  const visitedKeysRef = useRef<Set<string>>(new Set());
  const inFlightVisitKeysRef = useRef<Set<string>>(new Set());

  const applySnapshot = useCallback((data: LearnerSnapshotResponse) => {
    const nextUser = data.user ?? null;
    setUser(nextUser);
    if (!nextUser) {
      setProgressByLessonId({});
      setBookmarkedByLessonId({});
      setQuizByLessonId({});
      visitedKeysRef.current.clear();
      inFlightVisitKeysRef.current.clear();
      setSnapshotReady(true);
      return;
    }

    setProgressByLessonId(data.progressByLessonId ?? {});
    setBookmarkedByLessonId(buildBookmarkMap(data.bookmarkedLessonIds));
    setQuizByLessonId(data.quizByLessonId ?? {});
    setGuestQuizPassedByLessonId({});
    setSnapshotReady(true);
  }, []);

  const refreshSession = useCallback(async () => {
    try {
      const response = await fetch("/api/learner/snapshot", {
        method: "GET",
        cache: "no-store",
      });
      if (!response.ok) {
        applySnapshot({ user: null });
        return;
      }
      const data = (await response.json()) as LearnerSnapshotResponse;
      applySnapshot(data);
    } catch {
      applySnapshot({ user: null });
    } finally {
      setLoading(false);
    }
  }, [applySnapshot]);

  useEffect(() => {
    let active = true;
    fetch("/api/learner/snapshot", {
      method: "GET",
      cache: "no-store",
    })
      .then((res) => (res.ok ? res.json() : { user: null }))
      .then((data: LearnerSnapshotResponse) => {
        if (!active) return;
        applySnapshot(data);
      })
      .catch(() => {
        if (!active) return;
        applySnapshot({ user: null });
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [applySnapshot]);

  const setLessonProgressLocal = useCallback(
    (lessonId: string, status: LessonProgressStatus) => {
      if (user) {
        visitedKeysRef.current.add(`${user.id}:${lessonId}`);
      }
      setProgressByLessonId((prev) =>
        prev[lessonId] === status ? prev : { ...prev, [lessonId]: status },
      );
    },
    [user],
  );

  const setLessonBookmarkLocal = useCallback(
    (lessonId: string, bookmarked: boolean) => {
      setBookmarkedByLessonId((prev) => {
        if (Boolean(prev[lessonId]) === bookmarked) return prev;
        if (!bookmarked) {
          const next = { ...prev };
          delete next[lessonId];
          return next;
        }
        return { ...prev, [lessonId]: true };
      });
    },
    [],
  );

  const setLessonQuizLocal = useCallback(
    (lessonId: string, attempt: UserQuizAttemptRecord) => {
      setQuizByLessonId((prev) => ({ ...prev, [lessonId]: attempt }));
    },
    [],
  );

  const setGuestQuizPassedLocal = useCallback(
    (lessonId: string, passed: boolean) => {
      setGuestQuizPassedByLessonId((prev) =>
        prev[lessonId] === passed ? prev : { ...prev, [lessonId]: passed },
      );
    },
    [],
  );

  const markLessonVisitedOnce = useCallback(
    (lessonId: string, locale: Locale) => {
      if (!user || !snapshotReady) return;
      const visitKey = `${user.id}:${lessonId}`;
      const knownStatus = progressByLessonId[lessonId];

      // Already completed or already synced this session: avoid redundant DB transaction.
      if (
        visitedKeysRef.current.has(visitKey) ||
        inFlightVisitKeysRef.current.has(visitKey) ||
        knownStatus === "completed"
      ) {
        visitedKeysRef.current.add(visitKey);
        return;
      }

      inFlightVisitKeysRef.current.add(visitKey);
      if (!knownStatus || knownStatus === "not_started") {
        setProgressByLessonId((prev) =>
          prev[lessonId] ? prev : { ...prev, [lessonId]: "in_progress" },
        );
      }

      void fetch("/api/progress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lessonId, locale, action: "visit" }),
      })
        .then(async (res) => {
          if (!res.ok) return;
          visitedKeysRef.current.add(visitKey);
          const data = (await res.json()) as {
            progress?: { status?: LessonProgressStatus };
          };
          if (data.progress?.status) {
            const serverStatus = data.progress.status;
            setProgressByLessonId((prev) => {
              if (prev[lessonId] === "completed" && serverStatus !== "completed") {
                return prev;
              }
              return prev[lessonId] === serverStatus
                ? prev
                : { ...prev, [lessonId]: serverStatus };
            });
          }
        })
        .catch(() => {
          // Non-fatal background sync error.
        })
        .finally(() => {
          inFlightVisitKeysRef.current.delete(visitKey);
        });
    },
    [progressByLessonId, snapshotReady, user],
  );

  return (
    <LearnerSessionContext.Provider
      value={{
        user,
        loading,
        snapshotReady,
        progressByLessonId,
        bookmarkedByLessonId,
        quizByLessonId,
        guestQuizPassedByLessonId,
        refreshSession,
        setLessonProgressLocal,
        setLessonBookmarkLocal,
        setLessonQuizLocal,
        setGuestQuizPassedLocal,
        markLessonVisitedOnce,
      }}
    >
      {children}
    </LearnerSessionContext.Provider>
  );
}

export function useLearnerSession(): LearnerSessionContextValue {
  return useContext(LearnerSessionContext);
}
