import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { describeEngineError, EngineApiError } from '../../shared/api/client';
import {
  launchLessonSession,
  fetchLessonSession,
  requestLessonHint,
  submitLessonAttempt,
} from '../../shared/api/engineApi';
import { queryKeys } from '../../shared/query/queryClient';
import type {
  AttemptResult,
  LearningSessionDTO,
  LessonResult,
  LocalizedText,
} from '../../models/engine/types';

interface SubmitAttemptVariables {
  sessionId: string;
  itemId: string;
  response: unknown;
  responseTimeMs: number;
}

interface RequestHintVariables {
  sessionId: string;
  itemId: string;
}

export function useEngineLessonViewModel(lessonId: string) {
  const queryClient = useQueryClient();
  const sessionKey = useMemo(
    () => queryKeys.lessonSession(lessonId),
    [lessonId],
  );
  const [attempt, setAttempt] = useState<AttemptResult | null>(null);
  const [hint, setHint] = useState<LocalizedText | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const itemStartedAt = useRef<number>(Date.now());
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const sessionQuery = useQuery({
    queryKey: sessionKey,
    queryFn: () => launchLessonSession(lessonId),
    staleTime: 0,
    gcTime: 0,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });

  const submitMutation = useMutation({
    mutationFn: (variables: SubmitAttemptVariables) =>
      submitLessonAttempt(variables.sessionId, {
        itemId: variables.itemId,
        response: variables.response,
        responseTimeMs: variables.responseTimeMs,
      }),
  });

  const refreshMutation = useMutation({
    mutationFn: (sessionId: string) => fetchLessonSession(sessionId),
    onSuccess: fresh => {
      queryClient.setQueryData(sessionKey, fresh);
    },
  });

  const hintMutation = useMutation({
    mutationFn: (variables: RequestHintVariables) =>
      requestLessonHint(variables.sessionId, variables.itemId),
  });

  const session = sessionQuery.data ?? null;
  const currentItem = session?.currentItem ?? null;
  const result: LessonResult | null =
    session?.status === 'completed' ? session.result ?? null : null;

  const launch = useCallback(async () => {
    if (mounted.current) {
      setAttempt(null);
      setHint(null);
      setActionError(null);
    }
    itemStartedAt.current = Date.now();
    await queryClient.resetQueries({ queryKey: sessionKey });
  }, [queryClient, sessionKey]);

  const submit = useCallback(
    async (response: unknown) => {
      const current = session?.currentItem;
      if (
        !current ||
        submitMutation.isPending ||
        refreshMutation.isPending ||
        attempt
      ) {
        return;
      }
      setActionError(null);
      try {
        const outcome = await submitMutation.mutateAsync({
          sessionId: session.id,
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
        setActionError(describeEngineError(err));
        if (err instanceof EngineApiError && err.code === 'ITEM_MISMATCH') {
          try {
            await refreshMutation.mutateAsync(session.id);
          } catch {
            // Ignore refresh failure; the original error is already shown.
          }
        }
      }
    },
    [attempt, refreshMutation, session, submitMutation],
  );

  const advance = useCallback(async () => {
    if (!attempt || !session) {
      return;
    }
    if (attempt.result) {
      queryClient.setQueryData<LearningSessionDTO>(sessionKey, prev =>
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
      queryClient.setQueryData<LearningSessionDTO>(sessionKey, prev =>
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
    setActionError(null);
    try {
      await refreshMutation.mutateAsync(session.id);
      itemStartedAt.current = Date.now();
    } catch (err) {
      if (mounted.current) {
        setActionError(describeEngineError(err));
      }
    }
  }, [attempt, queryClient, refreshMutation, session, sessionKey]);

  const requestHint = useCallback(async () => {
    const current = session?.currentItem;
    if (
      !current ||
      hintMutation.isPending ||
      submitMutation.isPending ||
      refreshMutation.isPending
    ) {
      return;
    }
    setActionError(null);
    try {
      const outcome = await hintMutation.mutateAsync({
        sessionId: session.id,
        itemId: current.itemId,
      });
      if (!mounted.current) {
        return;
      }
      setHint(outcome.hint.text);
      queryClient.setQueryData<LearningSessionDTO>(sessionKey, prev =>
        prev && prev.currentItem
          ? {
              ...prev,
              currentItem: {
                ...prev.currentItem,
                hintsUsed: outcome.hintsUsed,
              },
            }
          : prev,
      );
    } catch (err) {
      if (!mounted.current) {
        return;
      }
      if (err instanceof EngineApiError && err.code === 'NO_MORE_HINTS') {
        setActionError('اس سوال کے لیے مزید اشارے دستیاب نہیں ہیں۔');
      } else {
        setActionError(describeEngineError(err));
      }
    }
  }, [
    hintMutation,
    queryClient,
    refreshMutation,
    session,
    sessionKey,
    submitMutation,
  ]);

  const hintsRemaining = currentItem
    ? Math.max(0, currentItem.hintsAvailable - currentItem.hintsUsed)
    : 0;
  const loading = sessionQuery.isPending;
  const submitting = submitMutation.isPending || refreshMutation.isPending;
  const hintLoading = hintMutation.isPending;
  const error = actionError
    ? actionError
    : sessionQuery.isError
    ? describeEngineError(sessionQuery.error)
    : null;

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

export type EngineLessonViewModel = ReturnType<typeof useEngineLessonViewModel>;
