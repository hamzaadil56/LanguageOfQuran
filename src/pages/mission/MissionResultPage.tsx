import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getGateScore, type MissionState } from '../../models/mission';
import { PrimaryButton } from '../../shared/components/PrimaryButton';
import { SecondaryButton } from '../../shared/components/SecondaryButton';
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

interface MissionResultPageProps {
  state: MissionState;
  onReset: () => void;
  onReturnToCourse: () => void;
}

export function MissionResultPage({
  state,
  onReset,
  onReturnToCourse,
}: MissionResultPageProps) {
  const insets = useSafeAreaInsets();
  const { styles } = useThemeStyles(createStyles);
  const score = getGateScore(state);

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={{ paddingBottom: 28 + insets.bottom }}
      showsVerticalScrollIndicator={false}
    >
      <View style={[styles.hero, { paddingTop: insets.top + 34 }]}>
        <View style={styles.circleOne} />
        <View style={styles.circleTwo} />
        <View style={styles.confettiOne} />
        <View style={styles.confettiTwo} />
        <View style={styles.confettiThree} />
        <View style={styles.emblem}>
          <Text style={styles.emblemStar}>✦</Text>
          <View style={styles.emblemCheck}>
            <Text style={styles.emblemCheckText}>✓</Text>
          </View>
        </View>
        <View style={styles.eyebrow}>
          <Text style={styles.eyebrowText}>دروازہ کھل گیا</Text>
        </View>
        <Text style={styles.title}>پہلا مشن مکمل!</Text>
        <Text style={styles.subtitle}>
          آپ نے ۲۸ حروفِ ہجاء اور زبر، زیر، پیش کو پہچان لیا۔ اگلے مشن کا راستہ
          کھل گیا ہے۔
        </Text>
      </View>

      <View style={styles.body}>
        <View style={styles.stats}>
          <View style={styles.stat}>
            <Text style={styles.statValue}>{toUrduDigits(state.xp)}</Text>
            <Text style={styles.statLabel}>کل XP</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.stat}>
            <Text style={styles.statValue}>
              {toUrduDigits(score.percentage)}٪
            </Text>
            <Text style={styles.statLabel}>امتحان</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.stat}>
            <Text style={styles.statValue}>
              {toUrduDigits(score.correct)}/{toUrduDigits(score.total)}
            </Text>
            <Text style={styles.statLabel}>درست جواب</Text>
          </View>
        </View>

        <View style={styles.masteryCard}>
          <Text style={styles.masteryTitle}>آپ نے کیا سیکھا</Text>
          <View style={styles.conceptChips}>
            {['حروفِ ہجاء', 'زبر / فتحہ', 'زیر / کسرہ', 'پیش / ضمہ'].map(
              concept => (
                <View key={concept} style={styles.masteryChip}>
                  <Text style={styles.masteryChipText}>{concept}</Text>
                </View>
              ),
            )}
          </View>
        </View>

        <View style={styles.unlockCard}>
          <View style={styles.unlockIcon}>
            <Text style={styles.unlockIconText}>✦</Text>
          </View>
          <View style={styles.unlockCopy}>
            <Text style={styles.unlockLabel}>اگلا انعام</Text>
            <Text style={styles.unlockTitle}>اگلا مشن کھل گیا</Text>
          </View>
        </View>

        <View style={styles.actions}>
          <PrimaryButton
            testID="return-to-course-button"
            label="کورس کے نقشے پر جائیں"
            onPress={onReturnToCourse}
          />
          <SecondaryButton
            testID="restart-mission-button"
            label="مشن دوبارہ کھیلیں"
            onPress={onReset}
          />
        </View>
      </View>
    </ScrollView>
  );
}

const createStyles = ({ colors, shadows }: AppTheme) =>
  StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: colors.background,
    },
    hero: {
      alignItems: 'center',
      backgroundColor: colors.brand,
      paddingHorizontal: spacing[6],
      paddingBottom: spacing[8],
      overflow: 'hidden',
    },
    circleOne: {
      position: 'absolute',
      width: 220,
      height: 220,
      borderRadius: radii.full,
      top: -100,
      right: -90,
      backgroundColor: colors.onPrimarySubtle,
    },
    circleTwo: {
      position: 'absolute',
      width: 150,
      height: 150,
      borderRadius: radii.full,
      left: -70,
      bottom: -60,
      backgroundColor: colors.accentSoft,
    },
    confettiOne: {
      position: 'absolute',
      width: 9,
      height: 20,
      borderRadius: radii.full,
      backgroundColor: colors.accent,
      left: '18%',
      top: 88,
      transform: [{ rotate: '25deg' }],
    },
    confettiTwo: {
      position: 'absolute',
      width: 10,
      height: 18,
      borderRadius: radii.full,
      backgroundColor: colors.onPrimaryMuted,
      right: '18%',
      top: 104,
      transform: [{ rotate: '-30deg' }],
    },
    confettiThree: {
      position: 'absolute',
      width: 10,
      height: 10,
      borderRadius: radii.full,
      backgroundColor: colors.accent,
      right: '26%',
      top: 48,
    },
    emblem: {
      width: 84,
      height: 84,
      borderRadius: radii.full,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.onPrimarySubtle,
      borderWidth: 2,
      borderColor: colors.accentBorder,
      marginBottom: spacing[3],
    },
    emblemStar: {
      ...fontStyles.sans.bold,
      color: colors.accent,
      fontSize: fontSize[36],
      lineHeight: bodyLineHeight(fontSize[36]),
    },
    emblemCheck: {
      position: 'absolute',
      right: spacing[1],
      bottom: 2,
      width: 32,
      height: 32,
      borderRadius: radii.full,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.accent,
    },
    emblemCheckText: {
      ...fontStyles.sans.bold,
      color: colors.onAccent,
      fontSize: fontSize[18],
      lineHeight: bodyLineHeight(fontSize[18]),
    },
    eyebrow: {
      backgroundColor: colors.accentSoft,
      borderRadius: radii.full,
      paddingHorizontal: spacing[3],
      paddingVertical: spacing[1],
      marginBottom: spacing[2],
    },
    eyebrowText: {
      ...fontStyles.arabicLabel.bold,
      color: colors.accent,
      fontSize: fontSize[12],
      lineHeight: bodyLineHeight(fontSize[12]),
      writingDirection: 'rtl',
    },
    title: {
      ...fontStyles.arabic.bold,
      color: colors.onPrimary,
      fontSize: fontSize[32],
      lineHeight: arabicLineHeight(fontSize[32]),
      textAlign: 'center',
      writingDirection: 'rtl',
    },
    subtitle: {
      ...fontStyles.arabic.regular,
      color: colors.onPrimaryMuted,
      fontSize: fontSize[15],
      lineHeight: arabicLineHeight(fontSize[15]),
      textAlign: 'center',
      writingDirection: 'rtl',
      marginTop: spacing[2],
    },
    body: {
      paddingHorizontal: spacing[4],
      marginTop: -spacing[4],
    },
    actions: {
      gap: spacing[3],
    },
    stats: {
      flexDirection: 'row-reverse',
      alignItems: 'center',
      justifyContent: 'space-around',
      borderRadius: radii.xl,
      backgroundColor: colors.background,
      borderWidth: 1,
      borderColor: colors.border,
      paddingVertical: spacing[4],
      paddingHorizontal: spacing[2],
      ...shadows.md,
      marginBottom: spacing[3],
    },
    stat: {
      flex: 1,
      alignItems: 'center',
    },
    statValue: {
      ...fontStyles.sans.bold,
      color: colors.primary,
      fontSize: fontSize[24],
      lineHeight: bodyLineHeight(fontSize[24]),
    },
    statLabel: {
      ...fontStyles.arabicLabel.semibold,
      color: colors.neutral500,
      fontSize: fontSize[12],
      lineHeight: bodyLineHeight(fontSize[12]),
      writingDirection: 'rtl',
    },
    statDivider: {
      width: StyleSheet.hairlineWidth,
      height: 34,
      backgroundColor: colors.border,
    },
    masteryCard: {
      backgroundColor: colors.background,
      borderRadius: radii.xl,
      borderWidth: 1,
      borderColor: colors.border,
      padding: spacing[4],
      marginBottom: spacing[3],
    },
    masteryTitle: {
      ...fontStyles.arabic.bold,
      color: colors.primary,
      fontSize: fontSize[18],
      lineHeight: arabicLineHeight(fontSize[18]),
      textAlign: 'right',
      writingDirection: 'rtl',
    },
    conceptChips: {
      flexDirection: 'row-reverse',
      flexWrap: 'wrap',
      gap: spacing[2],
      marginTop: spacing[2],
    },
    masteryChip: {
      backgroundColor: colors.neutralSurface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: radii.full,
      paddingHorizontal: spacing[3],
      paddingVertical: spacing[2],
    },
    masteryChipText: {
      ...fontStyles.arabicLabel.semibold,
      color: colors.primary,
      fontSize: fontSize[12],
      lineHeight: bodyLineHeight(fontSize[12]),
      writingDirection: 'rtl',
    },
    unlockCard: {
      flexDirection: 'row-reverse',
      alignItems: 'center',
      gap: spacing[3],
      backgroundColor: colors.accentSoft,
      borderRadius: radii.lg,
      borderWidth: 1,
      borderColor: colors.accentBorder,
      padding: spacing[3],
      marginBottom: spacing[3],
    },
    unlockIcon: {
      width: 44,
      height: 44,
      borderRadius: radii.md,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.accent,
    },
    unlockIconText: {
      ...fontStyles.sans.bold,
      color: colors.onAccent,
      fontSize: fontSize[22],
      lineHeight: bodyLineHeight(fontSize[22]),
    },
    unlockCopy: {
      flex: 1,
      alignItems: 'flex-end',
    },
    unlockLabel: {
      ...fontStyles.arabicLabel.regular,
      color: colors.mutedForeground,
      fontSize: fontSize[12],
      lineHeight: bodyLineHeight(fontSize[12]),
      writingDirection: 'rtl',
    },
    unlockTitle: {
      ...fontStyles.arabic.bold,
      color: colors.primary,
      fontSize: fontSize[16],
      lineHeight: arabicLineHeight(fontSize[16]),
      writingDirection: 'rtl',
    },
  });
