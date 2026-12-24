import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { PrimaryButton } from '../../shared/components/PrimaryButton';
import {
  arabicLineHeight,
  bodyLineHeight,
  fontStyles,
  fontSize,
  radii,
  spacing,
} from '../../shared/theme/tokens';
import {
  useThemeStyles,
  type AppTheme,
} from '../../shared/theme/ThemeProvider';
import type { CourseMapViewModel } from '../../viewmodels/course/useCourseMapViewModel';

interface LessonActionDockProps {
  dock: CourseMapViewModel['dock'];
  onStart: (courseMissionId: string, playableMissionId: string) => void;
}

export function LessonActionDock({ dock, onStart }: LessonActionDockProps) {
  const { styles } = useThemeStyles(createStyles);
  const insets = useSafeAreaInsets();

  return (
    <View
      style={[
        styles.positioner,
        { paddingBottom: Math.max(insets.bottom, spacing[3]) },
      ]}
      pointerEvents="box-none"
    >
      <View style={styles.card} testID="lesson-action-dock">
        <View style={styles.header}>
          <View style={styles.icon}>
            <Text style={styles.iconText}>{dock.icon}</Text>
          </View>
          <View style={styles.copy}>
            <Text style={styles.eyebrow}>{dock.eyebrow}</Text>
            <Text numberOfLines={1} style={styles.title}>
              {dock.title}
            </Text>
            <Text numberOfLines={1} style={styles.stepTitle}>
              {dock.stepTitle}
            </Text>
          </View>
        </View>

        <View style={styles.buttonWrap}>
          <PrimaryButton
            testID="start-next-mission-button"
            label={dock.buttonLabel}
            disabled={!dock.canStart}
            onPress={() => {
              if (dock.canStart && dock.courseMissionId && dock.missionId) {
                onStart(dock.courseMissionId, dock.missionId);
              }
            }}
          />
        </View>
      </View>
    </View>
  );
}

const createStyles = ({ colors, shadows }: AppTheme) =>
  StyleSheet.create({
    positioner: {
      position: 'absolute',
      left: 0,
      right: 0,
      bottom: 0,
      paddingHorizontal: spacing[4],
    },
    card: {
      borderRadius: radii.xl,
      backgroundColor: colors.canvasSurface,
      borderWidth: 1,
      borderColor: colors.canvasBorder,
      padding: spacing[4],
      ...shadows.md,
    },
    header: {
      flexDirection: 'row-reverse',
      alignItems: 'center',
      gap: spacing[3],
    },
    icon: {
      width: 50,
      height: 50,
      borderRadius: radii.lg,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.accent,
    },
    iconText: {
      ...fontStyles.arabic.bold,
      color: colors.onAccent,
      fontSize: fontSize[28],
      lineHeight: arabicLineHeight(fontSize[28]),
    },
    copy: {
      flex: 1,
      alignItems: 'flex-end',
    },
    eyebrow: {
      ...fontStyles.arabicLabel.bold,
      color: colors.onCanvas,
      fontSize: fontSize[12],
      lineHeight: bodyLineHeight(fontSize[12]),
      writingDirection: 'rtl',
    },
    title: {
      ...fontStyles.arabic.bold,
      color: colors.onCanvas,
      fontSize: fontSize[18],
      lineHeight: arabicLineHeight(fontSize[18]),
      textAlign: 'right',
      writingDirection: 'rtl',
    },
    stepTitle: {
      ...fontStyles.arabicLabel.regular,
      color: colors.onCanvasMuted,
      fontSize: fontSize[12],
      lineHeight: bodyLineHeight(fontSize[12]),
      writingDirection: 'rtl',
    },
    buttonWrap: {
      marginTop: spacing[3],
    },
  });
