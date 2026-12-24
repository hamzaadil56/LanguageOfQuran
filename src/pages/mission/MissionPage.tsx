import React from 'react';
import { StyleSheet, View } from 'react-native';
import { CompletionToast } from '../../components/mission/CompletionToast';
import {
  useThemeStyles,
  type AppTheme,
} from '../../shared/theme/ThemeProvider';
import { useMissionViewModel } from '../../viewmodels/mission/useMissionViewModel';
import { AssessmentPage } from './AssessmentPage';
import { ConceptLessonPage } from './ConceptLessonPage';
import { MissionResultPage } from './MissionResultPage';

interface MissionPageProps {
  missionId?: string;
  onBackToCourse: () => void;
  onMissionCompleted: () => void;
}

export function MissionPage({
  missionId,
  onBackToCourse,
  onMissionCompleted,
}: MissionPageProps) {
  const { styles } = useThemeStyles(createStyles);
  const model = useMissionViewModel({
    missionId,
    onMissionCompleted,
  });
  const { mission, state, activeStation, completionNotice, actions } = model;

  let content: React.ReactNode = null;

  if (state.phase === 'result') {
    content = (
      <MissionResultPage
        state={state}
        onReset={actions.resetMission}
        onReturnToCourse={onBackToCourse}
      />
    );
  } else if (state.phase === 'concept' && activeStation?.kind === 'concept') {
    content = (
      <ConceptLessonPage
        key={activeStation.id}
        station={activeStation}
        onComplete={() => actions.sendAction({ type: 'COMPLETE_CONCEPT' })}
        onExit={onBackToCourse}
      />
    );
  } else if (
    state.phase === 'assessment' &&
    activeStation?.kind === 'assessment'
  ) {
    content = (
      <AssessmentPage
        mission={mission}
        state={state}
        station={activeStation}
        dispatch={actions.sendAction}
        onExit={onBackToCourse}
      />
    );
  }

  return (
    <View style={styles.root}>
      {content}
      {completionNotice && state.phase !== 'result' && (
        <CompletionToast notice={completionNotice} />
      )}
    </View>
  );
}

const createStyles = ({ colors }: AppTheme) =>
  StyleSheet.create({
    root: {
      flex: 1,
      backgroundColor: colors.background,
    },
  });
