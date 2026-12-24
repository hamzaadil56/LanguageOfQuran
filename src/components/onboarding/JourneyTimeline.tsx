import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { JourneyStage } from '../../models/onboarding';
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
import { toUrduDigits } from '../../shared/utils/numerals';

interface JourneyTimelineProps {
  stages: JourneyStage[];
}

export function JourneyTimeline({ stages }: JourneyTimelineProps) {
  const { styles } = useThemeStyles(createStyles);

  return (
    <View style={styles.timeline}>
      {stages.map((stage, index) => (
        <View key={stage.id} style={styles.row}>
          <View style={styles.nodeColumn}>
            <View style={[styles.node, index === 0 && styles.nodeActive]}>
              <Text
                style={[styles.nodeText, index === 0 && styles.nodeActiveText]}
              >
                {toUrduDigits(index + 1)}
              </Text>
            </View>
            {index < stages.length - 1 && <View style={styles.connector} />}
          </View>
          <View style={styles.card}>
            <Text style={styles.stageTitle}>{stage.title}</Text>
            <Text style={styles.stageBody}>{stage.body}</Text>
            <Text style={styles.stageTag}>{stage.tag}</Text>
          </View>
        </View>
      ))}
    </View>
  );
}

const createStyles = ({ colors, shadows }: AppTheme) =>
  StyleSheet.create({
    timeline: {
      marginBottom: spacing[6],
    },
    row: {
      flexDirection: 'row-reverse',
      alignItems: 'stretch',
    },
    nodeColumn: {
      width: 48,
      alignItems: 'center',
    },
    node: {
      width: 36,
      height: 36,
      borderRadius: radii.full,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.neutralSurface,
      borderWidth: 2,
      borderColor: colors.border,
    },
    nodeActive: {
      backgroundColor: colors.brand,
      borderColor: colors.brand,
    },
    nodeText: {
      ...fontStyles.arabicLabel.bold,
      color: colors.mutedForeground,
      fontSize: fontSize[14],
      lineHeight: bodyLineHeight(fontSize[14]),
      writingDirection: 'rtl',
    },
    nodeActiveText: {
      color: colors.onPrimary,
    },
    connector: {
      flex: 1,
      width: 4,
      borderRadius: radii.full,
      backgroundColor: colors.border,
      marginVertical: spacing[1],
    },
    card: {
      flex: 1,
      borderRadius: radii.lg,
      backgroundColor: colors.background,
      borderWidth: 1,
      borderColor: colors.border,
      padding: spacing[4],
      marginBottom: spacing[3],
      ...shadows.sm,
    },
    stageTitle: {
      ...fontStyles.arabic.bold,
      color: colors.primary,
      fontSize: fontSize[18],
      lineHeight: arabicLineHeight(fontSize[18]),
      textAlign: 'right',
      writingDirection: 'rtl',
    },
    stageBody: {
      ...fontStyles.arabic.regular,
      color: colors.neutral700,
      fontSize: fontSize[14],
      lineHeight: arabicLineHeight(fontSize[14]),
      textAlign: 'right',
      writingDirection: 'rtl',
      marginTop: spacing[1],
    },
    stageTag: {
      ...fontStyles.arabicLabel.semibold,
      color: colors.accent,
      fontSize: fontSize[12],
      lineHeight: bodyLineHeight(fontSize[12]),
      writingDirection: 'rtl',
      marginTop: spacing[2],
    },
  });
