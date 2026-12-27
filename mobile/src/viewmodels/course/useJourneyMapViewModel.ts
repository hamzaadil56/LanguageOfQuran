import { useCallback, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import type { CoursePathDTO } from '@loq/contracts';
import {
  buildJourneyMap,
  type JourneyMap,
} from '../../models/journey/journeyMap';
import type { OnboardingProfile } from '../../models/onboarding';
import { describeEngineError } from '../../shared/api/client';
import { DEFAULT_ENGINE_COURSE_SLUG } from '../../shared/api/config';
import { fetchCoursePath } from '../../shared/api/engineApi';
import { queryKeys } from '../../shared/query/queryClient';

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
  const [selectedModuleId, setSelectedModuleId] = useState<string | null>(null);
  const displayName = profile?.name?.trim() || undefined;

  const courseQuery = useQuery({
    queryKey: queryKeys.coursePath(
      DEFAULT_ENGINE_COURSE_SLUG,
      displayName,
      'ur',
    ),
    queryFn: () =>
      fetchCoursePath(DEFAULT_ENGINE_COURSE_SLUG, {
        displayName,
        locale: 'ur',
      }),
    staleTime: 0,
  });

  const path: CoursePathDTO | null = courseQuery.data ?? null;

  let status: JourneyLoadStatus = 'loading';
  if (path) {
    status = 'ready';
  } else if (courseQuery.isError && !courseQuery.isFetching) {
    status = 'error';
  }

  const error = courseQuery.isError
    ? describeEngineError(courseQuery.error)
    : null;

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

  const { refetch } = courseQuery;
  const reload = useCallback(() => {
    refetch().catch(() => undefined);
  }, [refetch]);

  return {
    status,
    model,
    error,
    selectModule,
    reload,
  };
}
