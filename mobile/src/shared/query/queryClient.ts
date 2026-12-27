import { QueryClient } from '@tanstack/react-query';

export const queryKeys = {
  coursePath: (slug: string, displayName?: string, locale = 'ur') =>
    ['course-path', slug, displayName ?? null, locale] as const,
  lessonSession: (lessonId: string) => ['lesson-session', lessonId] as const,
};

export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        gcTime: 5 * 60_000,
        retry: 1,
        refetchOnWindowFocus: false,
      },
      mutations: {
        retry: 0,
      },
    },
  });
}
