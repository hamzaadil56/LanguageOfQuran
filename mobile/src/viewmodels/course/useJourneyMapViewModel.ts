import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { CoursePathDTO } from '@loq/contracts';
import {
  buildJourneyMap,
  type JourneyMap,
} from '../../models/journey/journeyMap';
import type { OnboardingProfile } from '../../models/onboarding';
import { describeEngineError } from '../../shared/api/client';
import { DEFAULT_ENGINE_COURSE_SLUG } from '../../shared/api/config';
import { fetchCoursePath } from '../../shared/api/engineApi';

export type JourneyLoadStatus = 'loading' | 'ready' | 'error';

export interface JourneyMapViewModel {
  status: JourneyLoadStatus;
  model: JourneyMap | null;
  error: string | null;
  selectModule: (moduleId: string) => void;
  reload: () => void;
}

export function useJourneyMapViewModel(
  profile: OnboardingProfile | null,
): JourneyMapViewModel {
  const [status, setStatus] = useState<JourneyLoadStatus>('loading');
  const [path, setPath] = useState<CoursePathDTO | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selectedModuleId, setSelectedModuleId] = useState<string | null>(null);
  const activeRef = useRef(true);
  const requestSeq = useRef(0);
  const displayName = profile?.name?.trim() || undefined;

  const load = useCallback(async () => {
    const seq = requestSeq.current + 1;
    requestSeq.current = seq;
    const isCurrent = () => activeRef.current && requestSeq.current === seq;
    setStatus('loading');
    setError(null);
    try {
      const result = await fetchCoursePath(DEFAULT_ENGINE_COURSE_SLUG, {
        displayName,
        locale: 'ur',
      });
      if (!isCurrent()) {
        return;
      }
      setPath(result);
      setStatus('ready');
    } catch (err) {
      if (!isCurrent()) {
        return;
      }
      setError(describeEngineError(err));
      setStatus('error');
    }
  }, [displayName]);

  useEffect(() => {
    activeRef.current = true;
    load();
    return () => {
      activeRef.current = false;
    };
  }, [load]);

  const selectModule = useCallback(
    (moduleId: string) => {
      if (!path) {
        return;
      }
      const target = path.modules.find(module => module.id === moduleId);
      if (!target || target.status === 'locked') {
        return;
      }
      setSelectedModuleId(moduleId);
    },
    [path],
  );

  const model = useMemo(
    () =>
      path
        ? buildJourneyMap(path, {
            selectedModuleId,
            learnerName: displayName,
          })
        : null,
    [path, selectedModuleId, displayName],
  );

  const reload = useCallback(() => {
    load();
  }, [load]);

  return {
    status,
    model,
    error,
    selectModule,
    reload,
  };
}
