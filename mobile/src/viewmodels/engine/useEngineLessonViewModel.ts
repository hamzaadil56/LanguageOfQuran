import { useCallback, useEffect, useRef, useState } from 'react';
import { describeEngineError, EngineApiError } from '../../shared/api/client';
import {
  launchLessonSession,
  fetchLessonSession,
  requestLessonHint,
  submitLessonAttempt,
} from '../../shared/api/engineApi';
import type {
  AttemptResult,
  LearningSessionDTO,
  LessonResult,
  LocalizedText,
} from '../../models/engine/types';

export function useEngineLessonViewModel(lessonId: string) {
  const [session, setSession] = useState<LearningSessionDTO | null>(null);
  const [attempt, setAttempt] = useState<AttemptResult | null>(null);
  const [result, setResult] = useState<LessonResult | null>(null);
  const [hint, setHint] = useState<LocalizedText | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [hintLoading, setHintLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const itemStartedAt = useRef<number>(Date.now());
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const launch = useCallback(async () => {
    setLoading(true);
    setError(null);
    setAttempt(null);
    setResult(null);
    setHint(null);
    try {
      const view = await launchLessonSession(lessonId);
      if (!mounted.current) {
        return;
      }
      if (view.status === 'completed' && view.result) {
        setSession(view);
        setResult(view.result);
      } else {
        setSession(view);
      }
      itemStartedAt.current = Date.now();
    } catch (err) {
      if (mounted.current) {
        setError(describeEngineError(err));
      }
    } finally {
      if (mounted.current) {
        setLoading(false);
      }
    }
  }, [lessonId]);

  useEffect(() => {
    launch();
  }, [launch]);

  const submit = useCallback(
    async (response: unknown) => {
      const current = session?.currentItem;
      if (!current || submitting || attempt) {
        return;
      }
      setSubmitting(true);
      setError(null);
      try {
        const outcome = await submitLessonAttempt(session.id, {
          itemId: current.itemId,
          response,
          responseTimeMs: Math.max(0, Date.now() - itemStartedAt.current),
        });
        if (!mounted.current) {
          return;
        }
        setAttempt(outcome);
      } catch (err) {
        if (!mounted.current) {
          return;
        }
        setError(describeEngineError(err));
        if (err instanceof EngineApiError && err.code === 'ITEM_MISMATCH') {
          try {
            const fresh = await fetchLessonSession(session.id);
            if (mounted.current) {
              setSession(fresh);
            }
          } catch {
            // Ignore refresh failure; the original error is already shown.
          }
        }
      } finally {
        if (mounted.current) {
          setSubmitting(false);
        }
      }
    },
    [attempt, session, submitting],
  );

  const advance = useCallback(async () => {
    if (!attempt || !session) {
      return;
    }
    if (attempt.result) {
      setResult(attempt.result);
      setSession(prev =>
        prev
          ? {
              ...prev,
              status: 'completed',
              currentItem: null,
              result: attempt.result,
            }
          : prev,
      );
      setAttempt(null);
      setHint(null);
      return;
    }
    if (attempt.nextItem) {
      setSession(prev =>
        prev
          ? {
              ...prev,
              status: attempt.sessionStatus,
              currentItem: attempt.nextItem,
            }
          : prev,
      );
      setAttempt(null);
      setHint(null);
      itemStartedAt.current = Date.now();
      return;
    }
    setAttempt(null);
    setHint(null);
    setSubmitting(true);
    try {
      const fresh = await fetchLessonSession(session.id);
      if (!mounted.current) {
        return;
      }
      setSession(fresh);
      if (fresh.status === 'completed' && fresh.result) {
        setResult(fresh.result);
      }
    } catch (err) {
      if (mounted.current) {
        setError(describeEngineError(err));
      }
    } finally {
      if (mounted.current) {
        setSubmitting(false);
      }
    }
  }, [attempt, session]);

  const requestHint = useCallback(async () => {
    const current = session?.currentItem;
    if (!current || hintLoading || submitting) {
      return;
    }
    setHintLoading(true);
    setError(null);
    try {
      const outcome = await requestLessonHint(session.id, current.itemId);
      if (!mounted.current) {
        return;
      }
      setHint(outcome.hint.text);
      setSession(prev =>
        prev && prev.currentItem
          ? {
              ...prev,
              currentItem: { ...prev.currentItem, hintsUsed: outcome.hintsUsed },
            }
          : prev,
      );
    } catch (err) {
      if (!mounted.current) {
        return;
      }
      if (err instanceof EngineApiError && err.code === 'NO_MORE_HINTS') {
        setError('اس سوال کے لیے مزید اشارے دستیاب نہیں ہیں۔');
      } else {
        setError(describeEngineError(err));
      }
    } finally {
      if (mounted.current) {
        setHintLoading(false);
      }
    }
  }, [hintLoading, session, submitting]);

  const currentItem = session?.currentItem ?? null;
  const hintsRemaining = currentItem
    ? Math.max(0, currentItem.hintsAvailable - currentItem.hintsUsed)
    : 0;

  return {
    loading,
    submitting,
    hintLoading,
    session,
    currentItem,
    attempt,
    result,
    hint,
    hintsRemaining,
    error,
    submit,
    advance,
    requestHint,
    restart: launch,
  };
}

export type EngineLessonViewModel = ReturnType<
  typeof useEngineLessonViewModel
>;
