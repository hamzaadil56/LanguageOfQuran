import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import {
  HURUF_AL_HIJJA_MISSION,
  MISSION_CATALOG,
} from '../../data/missionCatalog';
import {
  createInitialMissionState,
  missionReducer,
  type MissionAction,
  type MissionState,
} from '../../models/mission';
import { getStationShortTitle } from './missionPresentation';

export interface CompletionNotice {
  id: string;
  title: string;
  xp: number;
}

interface MissionViewModelParams {
  missionId?: string;
  onMissionCompleted?: () => void;
}

export function useMissionViewModel({
  missionId,
  onMissionCompleted,
}: MissionViewModelParams = {}) {
  const mission =
    MISSION_CATALOG.find(item => item.id === missionId) ??
    HURUF_AL_HIJJA_MISSION;
  const [completionNotice, setCompletionNotice] =
    useState<CompletionNotice | null>(null);
  const completionReported = useRef(false);
  const reducer = useCallback(
    (state: MissionState, action: MissionAction) =>
      missionReducer(state, action, mission),
    [mission],
  );
  const [state, dispatch] = useReducer(
    reducer,
    mission,
    createInitialMissionState,
  );
  const activeStation = mission.stations[state.activeStationIndex];

  useEffect(() => {
    if (!completionNotice) {
      return;
    }
    const timer = setTimeout(() => setCompletionNotice(null), 2200);
    return () => clearTimeout(timer);
  }, [completionNotice]);

  useEffect(() => {
    if (state.phase === 'result' && !completionReported.current) {
      completionReported.current = true;
      onMissionCompleted?.();
      return;
    }
    if (state.phase !== 'result') {
      completionReported.current = false;
    }
  }, [onMissionCompleted, state.phase]);

  const sendAction = useCallback(
    (action: MissionAction) => {
      if (action.type === 'RESET') {
        setCompletionNotice(null);
      }
      if (
        action.type === 'COMPLETE_CONCEPT' &&
        activeStation?.kind === 'concept'
      ) {
        setCompletionNotice({
          id: `${activeStation.id}-${Date.now()}`,
          title: getStationShortTitle(activeStation),
          xp: activeStation.xp,
        });
      }
      dispatch(action);
    },
    [activeStation, dispatch],
  );

  const resetMission = useCallback(() => {
    setCompletionNotice(null);
    dispatch({ type: 'RESET' });
  }, []);

  return {
    mission,
    state,
    activeStation,
    completionNotice,
    actions: {
      sendAction,
      resetMission,
    },
  };
}

export type MissionViewModel = ReturnType<typeof useMissionViewModel>;
