import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { CoursePathHeader } from '../../components/course/CoursePathHeader';
import { LearningPath } from '../../components/course/LearningPath';
import { LessonActionDock } from '../../components/course/LessonActionDock';
import { ModuleChapterRail } from '../../components/course/ModuleChapterRail';
import type { OnboardingProfile } from '../../models/onboarding';
import {
  arabicLineHeight,
  fontStyles,
  fontSize,
  radii,
  spacing,
} from '../../shared/theme/tokens';
import {
  useThemeStyles,
  type AppTheme,
} from '../../shared/theme/ThemeProvider';
import { useJourneyMapViewModel } from '../../viewmodels/course/useJourneyMapViewModel';

interface CourseMapPageProps {
  profile: OnboardingProfile | null;
  onOpenLesson: (lessonId: string, title: string) => void;
}

export function CourseMapPage({ profile, onOpenLesson }: CourseMapPageProps) {
  const { colors, theme, styles } = useThemeStyles(createStyles);
  const { status, model, error, selectModule, reload } =
    useJourneyMapViewModel(profile);

  if (status === 'loading' || (status === 'ready' && !model)) {
    return (
      <View style={styles.centered} testID="journey-map-loading">
        <StatusBar barStyle={theme.isDark ? 'light-content' : 'dark-content'} />
        <ActivityIndicator size="large" color={colors.brand} />
        <Text style={styles.centeredText}>نقشہ کھل رہا ہے…</Text>
      </View>
    );
  }

  if (status === 'error' || !model) {
    return (
      <View style={styles.centered} testID="journey-map-error">
        <StatusBar barStyle={theme.isDark ? 'light-content' : 'dark-content'} />
        <Text style={styles.errorEmoji}>⚠️</Text>
        <Text style={styles.centeredText}>
          {error ?? 'کورس لوڈ نہیں ہو سکا'}
        </Text>
        <Pressable
          testID="journey-map-retry"
          accessibilityRole="button"
          accessibilityLabel="دوبارہ کوشش کریں"
          onPress={reload}
          style={({ pressed }) => [
            styles.retryButton,
            pressed && styles.retryButtonPressed,
          ]}
        >
          <Text style={styles.retryButtonText}>دوبارہ کوشش کریں</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.screen} testID="journey-map-screen">
      <StatusBar barStyle={theme.isDark ? 'light-content' : 'dark-content'} />
      <CoursePathHeader model={model} />
      {model.chapters.length === 0 || model.totalLessons === 0 ? (
        <View style={styles.empty} testID="journey-map-empty">
          <Text style={styles.emptyText}>
            کورس میں ابھی کوئی ماڈیول شائع نہیں ہوا
          </Text>
        </View>
      ) : (
        <ScrollView
          style={styles.pathScroll}
          contentContainerStyle={styles.pathContent}
          showsVerticalScrollIndicator={false}
        >
          <ModuleChapterRail
            chapters={model.chapters}
            selectedModuleId={model.activeModuleId}
            onSelect={selectModule}
          />
          <LearningPath
            topics={model.topics}
            onOpenLesson={onOpenLesson}
          />
        </ScrollView>
      )}
      <LessonActionDock dock={model.dock} onStart={onOpenLesson} />
    </View>
  );
}

const createStyles = ({ colors }: AppTheme) =>
  StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: colors.canvas,
    },
    centered: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.canvas,
      padding: spacing[6],
      gap: spacing[3],
    },
    centeredText: {
      ...fontStyles.arabic.semibold,
      color: colors.onCanvas,
      fontSize: fontSize[16],
      lineHeight: arabicLineHeight(fontSize[16]),
      textAlign: 'center',
      writingDirection: 'rtl',
    },
    errorEmoji: {
      fontSize: fontSize[32],
    },
    retryButton: {
      minHeight: 50,
      borderRadius: radii.lg,
      backgroundColor: colors.accent,
      paddingHorizontal: spacing[5],
      alignItems: 'center',
      justifyContent: 'center',
    },
    retryButtonPressed: {
      opacity: 0.86,
    },
    retryButtonText: {
      ...fontStyles.arabic.semibold,
      color: colors.onAccent,
      fontSize: fontSize[15],
      lineHeight: arabicLineHeight(fontSize[15]),
      writingDirection: 'rtl',
    },
    pathScroll: {
      flex: 1,
    },
    pathContent: {
      paddingTop: spacing[4],
      paddingBottom: 196,
    },
    empty: {
      flex: 1,
      alignItems: 'center',
      paddingHorizontal: spacing[6],
      paddingTop: spacing[8],
    },
    emptyText: {
      ...fontStyles.arabic.semibold,
      color: colors.onCanvasMuted,
      fontSize: fontSize[15],
      lineHeight: arabicLineHeight(fontSize[15]),
      textAlign: 'center',
      writingDirection: 'rtl',
    },
  });
