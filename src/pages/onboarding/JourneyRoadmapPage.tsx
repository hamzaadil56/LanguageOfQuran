import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { EffortTierList } from '../../components/onboarding/EffortTierList';
import { JourneyTimeline } from '../../components/onboarding/JourneyTimeline';
import { PrimaryButton } from '../../shared/components/PrimaryButton';
import { ProgressHeader } from '../../shared/components/ProgressHeader';
import { ScreenFooter } from '../../shared/components/ScreenFooter';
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
import { toUrduDigits } from '../../shared/utils/numerals';
import type { OnboardingViewModel } from '../../viewmodels/onboarding/useOnboardingViewModel';

interface JourneyRoadmapPageProps {
  model: OnboardingViewModel;
}

export function JourneyRoadmapPage({ model }: JourneyRoadmapPageProps) {
  const { styles } = useThemeStyles(createStyles);
  const dailyMinutes = model.profile.dailyMinutes;

  return (
    <View style={styles.screen} testID="journey-roadmap-screen">
      <ProgressHeader
        title="آپ کا سیکھنے کا سفر"
        stepLabel={model.stepLabel}
        progress={model.progressValue}
        onBack={model.actions.back}
        backButtonTestID="onboarding-back-button"
      />
      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.intro}>
          یہ وہ راستہ ہے جو آپ کو قرآن کی زبان سمجھنے تک لے جائے گا۔
        </Text>

        <JourneyTimeline stages={model.journeyStages} />

        <Text style={styles.effortHeading}>آپ کا روزانہ کا عزم</Text>
        <EffortTierList
          tiers={model.effortTiers}
          activeTierId={model.activeEffortTier?.id}
        />

        {dailyMinutes != null && (
          <View style={styles.encouragement}>
            <Text style={styles.encouragementTitle}>
              {model.profile.name.trim() || 'دوست'}، آپ نے روزانہ{' '}
              {toUrduDigits(dailyMinutes)} منٹ کا عزم کیا ہے
            </Text>
            <Text style={styles.encouragementBody}>
              مستقل مزاجی ہی وہ راز ہے جو تھوڑے وقت کو بھی بڑی منزل بنا دیتا ہے۔
            </Text>
          </View>
        )}
      </ScrollView>
      <ScreenFooter>
        <PrimaryButton
          testID="roadmap-start-button"
          label="سفر شروع کریں"
          onPress={model.actions.complete}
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
      paddingBottom: spacing[6],
    },
    intro: {
      ...fontStyles.arabic.regular,
      color: colors.neutral700,
      fontSize: fontSize[15],
      lineHeight: arabicLineHeight(fontSize[15]),
      textAlign: 'right',
      writingDirection: 'rtl',
      marginBottom: spacing[5],
    },
    effortHeading: {
      ...fontStyles.arabic.bold,
      color: colors.primary,
      fontSize: fontSize[18],
      lineHeight: arabicLineHeight(fontSize[18]),
      textAlign: 'right',
      writingDirection: 'rtl',
      marginBottom: spacing[3],
    },
    encouragement: {
      marginTop: spacing[5],
      borderRadius: radii.lg,
      backgroundColor: colors.brand,
      padding: spacing[4],
    },
    encouragementTitle: {
      ...fontStyles.arabic.bold,
      color: colors.onPrimary,
      fontSize: fontSize[16],
      lineHeight: arabicLineHeight(fontSize[16]),
      textAlign: 'right',
      writingDirection: 'rtl',
    },
    encouragementBody: {
      ...fontStyles.arabic.regular,
      color: colors.onPrimaryMuted,
      fontSize: fontSize[14],
      lineHeight: arabicLineHeight(fontSize[14]),
      textAlign: 'right',
      writingDirection: 'rtl',
      marginTop: spacing[2],
    },
  });
