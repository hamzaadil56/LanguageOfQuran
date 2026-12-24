import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { PracticeCard } from '../../components/mission/PracticeCard';
import { RemediationView } from '../../components/mission/RemediationView';
import type {
  AssessmentStationDefinition,
  MissionAction,
  MissionDefinition,
  MissionState,
} from '../../models/mission';
import { PrimaryButton } from '../../shared/components/PrimaryButton';
import { ProgressHeader } from '../../shared/components/ProgressHeader';
import { ScreenFooter } from '../../shared/components/ScreenFooter';
import { spacing } from '../../shared/theme/tokens';
import {
  useThemeStyles,
  type AppTheme,
} from '../../shared/theme/ThemeProvider';
import { useAssessmentViewModel } from '../../viewmodels/mission/useAssessmentViewModel';

interface AssessmentPageProps {
  mission: MissionDefinition;
  state: MissionState;
  station: AssessmentStationDefinition;
  dispatch: (action: MissionAction) => void;
  onExit: () => void;
}

export function AssessmentPage({
  mission,
  state,
  station,
  dispatch,
  onExit,
}: AssessmentPageProps) {
  const insets = useSafeAreaInsets();
  const { styles } = useThemeStyles(createStyles);
  const model = useAssessmentViewModel({
    mission,
    state,
    station,
    dispatch,
    onExit,
  });

  if (model.remediation || !model.question) {
    return (
      <View style={styles.screen}>
        <ProgressHeader
          title={model.header.title}
          stepLabel={model.header.stepLabel}
          progress={model.header.progress}
          onBack={model.actions.exit}
          backButtonTestID="exit-station-button"
          backAccessibilityLabel="کورس کے نقشے پر جائیں"
        />
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            styles.scroll,
            { paddingBottom: 36 + insets.bottom },
          ]}
        >
          <RemediationView state={state} onRetry={model.actions.retry} />
        </ScrollView>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <ProgressHeader
        title={model.header.title}
        stepLabel={model.header.stepLabel}
        progress={model.header.progress}
        onBack={model.actions.exit}
        backButtonTestID="exit-station-button"
        backAccessibilityLabel="کورس کے نقشے پر جائیں"
      />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scroll,
          { paddingBottom: 120 + insets.bottom },
        ]}
      >
        <PracticeCard
          question={model.question}
          selectedOptionId={state.gate.selectedOptionId}
          submitted={model.submitted}
          onSelect={model.actions.selectOption}
        />
      </ScrollView>
      <ScreenFooter overlay>
        <PrimaryButton
          testID={model.primaryButton.testID}
          disabled={model.primaryButton.disabled}
          label={model.primaryButton.label}
          onPress={model.primaryButton.onPress}
        />
      </ScreenFooter>
    </View>
  );
}

const createStyles = ({ colors }: AppTheme) =>
  StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: colors.background,
    },
    scroll: {
      paddingHorizontal: spacing[4],
      paddingTop: spacing[5],
    },
  });
