import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { MissionState } from '../../models/mission';
import { getGateScore } from '../../models/mission';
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
import { toUrduDigits } from '../../shared/utils/numerals';

interface RemediationViewProps {
  state: MissionState;
  onRetry: () => void;
}

export function RemediationView({ state, onRetry }: RemediationViewProps) {
  const { styles } = useThemeStyles(createStyles);
  const score = getGateScore(state);
  return (
    <View style={styles.card} testID="gate-remediation">
      <View style={styles.icon}>
        <Text style={styles.iconText}>↻</Text>
      </View>
      <Text style={styles.title}>بہت قریب آ گئے!</Text>
      <Text style={styles.body}>
        آپ کے {toUrduDigits(score.correct)} جواب درست تھے۔ اگلا دروازہ کھولنے کے
        لیے کم از کم چار درست جواب چاہیے۔
      </Text>
      <View style={styles.review}>
        <Text style={styles.reviewTitle}>ان نکات کو دہرائیں</Text>
        <View style={styles.conceptChips}>
          {state.gate.missedConcepts.map(concept => (
            <View key={concept} style={styles.conceptChip}>
              <Text style={styles.conceptChipText}>{concept}</Text>
            </View>
          ))}
        </View>
        <Text style={styles.tip}>
          زبر حرف کے اوپر، زیر نیچے اور پیش اوپر بنی ہوئی علامت ہے۔ دوبارہ کوشش
          میں نئے سوالات ملیں گے۔
        </Text>
      </View>
      <PrimaryButton
        testID="retry-gate-button"
        label="دوبارہ کوشش کریں"
        onPress={onRetry}
      />
    </View>
  );
}

const createStyles = ({ colors }: AppTheme) =>
  StyleSheet.create({
    card: {
      backgroundColor: colors.background,
      borderRadius: radii.xl,
      borderWidth: 1,
      borderColor: colors.border,
      padding: spacing[5],
    },
    icon: {
      width: 64,
      height: 64,
      borderRadius: radii.lg,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.accentSoft,
      alignSelf: 'center',
      marginBottom: spacing[3],
    },
    iconText: {
      ...fontStyles.sans.bold,
      color: colors.primary,
      fontSize: fontSize[32],
      lineHeight: bodyLineHeight(fontSize[32]),
    },
    title: {
      ...fontStyles.arabic.bold,
      color: colors.primary,
      fontSize: fontSize[26],
      lineHeight: arabicLineHeight(fontSize[26]),
      textAlign: 'center',
      writingDirection: 'rtl',
    },
    body: {
      ...fontStyles.arabic.regular,
      color: colors.neutral700,
      fontSize: fontSize[15],
      lineHeight: arabicLineHeight(fontSize[15]),
      textAlign: 'center',
      writingDirection: 'rtl',
      marginTop: spacing[1],
      marginBottom: spacing[4],
    },
    review: {
      backgroundColor: colors.neutralSurface,
      borderRadius: radii.lg,
      padding: spacing[4],
      marginBottom: spacing[4],
    },
    reviewTitle: {
      ...fontStyles.arabic.bold,
      color: colors.primary,
      fontSize: fontSize[16],
      lineHeight: arabicLineHeight(fontSize[16]),
      textAlign: 'right',
      writingDirection: 'rtl',
    },
    conceptChips: {
      flexDirection: 'row-reverse',
      flexWrap: 'wrap',
      gap: spacing[2],
      marginTop: spacing[2],
    },
    conceptChip: {
      backgroundColor: colors.brand,
      borderRadius: radii.full,
      paddingHorizontal: spacing[3],
      paddingVertical: spacing[2],
    },
    conceptChipText: {
      ...fontStyles.arabicLabel.semibold,
      color: colors.onPrimary,
      fontSize: fontSize[12],
      lineHeight: bodyLineHeight(fontSize[12]),
      writingDirection: 'rtl',
    },
    tip: {
      ...fontStyles.arabic.regular,
      color: colors.mutedForeground,
      fontSize: fontSize[13],
      lineHeight: arabicLineHeight(fontSize[13]),
      textAlign: 'right',
      writingDirection: 'rtl',
      marginTop: spacing[3],
    },
  });
