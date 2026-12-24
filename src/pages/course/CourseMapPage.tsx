import React from 'react';
import { ScrollView, StatusBar, StyleSheet, View } from 'react-native';
import { CoursePathHeader } from '../../components/course/CoursePathHeader';
import { LearningPath } from '../../components/course/LearningPath';
import { LessonActionDock } from '../../components/course/LessonActionDock';
import type { OnboardingProfile } from '../../models/onboarding';
import { spacing } from '../../shared/theme/tokens';
import {
  useThemeStyles,
  type AppTheme,
} from '../../shared/theme/ThemeProvider';
import { useCourseMapViewModel } from '../../viewmodels/course/useCourseMapViewModel';

interface CourseMapPageProps {
  profile: OnboardingProfile | null;
  completedMissionIds: string[];
  onOpenMission: (courseMissionId: string, playableMissionId: string) => void;
}

export function CourseMapPage({
  profile,
  completedMissionIds,
  onOpenMission,
}: CourseMapPageProps) {
  const { theme, styles } = useThemeStyles(createStyles);
  const model = useCourseMapViewModel(profile, completedMissionIds);

  return (
    <View style={styles.screen} testID="course-map-screen">
      <StatusBar barStyle={theme.isDark ? 'light-content' : 'dark-content'} />
      <CoursePathHeader model={model} />
      <ScrollView
        style={styles.pathScroll}
        contentContainerStyle={styles.pathContent}
        showsVerticalScrollIndicator={false}
      >
        <LearningPath
          steps={model.path.steps}
          nextModule={model.path.nextModule}
          onOpenMission={onOpenMission}
        />
      </ScrollView>
      <LessonActionDock dock={model.dock} onStart={onOpenMission} />
    </View>
  );
}

const createStyles = ({ colors }: AppTheme) =>
  StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: colors.canvas,
    },
    pathScroll: {
      flex: 1,
    },
    pathContent: {
      paddingTop: spacing[4],
      paddingBottom: 196,
    },
  });
