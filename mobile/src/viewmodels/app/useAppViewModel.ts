import { useAppStore } from '../../stores/appStore';

export type { AppRoute } from '../../stores/appStore';

export function useAppViewModel() {
  const route = useAppStore(state => state.route);
  const profile = useAppStore(state => state.profile);
  const activeEngineLesson = useAppStore(state => state.activeEngineLesson);
  const completeOnboarding = useAppStore(state => state.completeOnboarding);
  const openEngineLesson = useAppStore(state => state.openEngineLesson);
  const returnToCourse = useAppStore(state => state.returnToCourse);

  return {
    route,
    profile,
    activeEngineLesson,
    actions: {
      completeOnboarding,
      openEngineLesson,
      returnToCourse,
    },
  };
}
