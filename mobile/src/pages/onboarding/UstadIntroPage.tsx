import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { UstadAvatar } from '../../components/onboarding/UstadAvatar';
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
import type { OnboardingViewModel } from '../../viewmodels/onboarding/useOnboardingViewModel';

interface UstadIntroPageProps {
  model: OnboardingViewModel;
}

export function UstadIntroPage({ model }: UstadIntroPageProps) {
  const { styles } = useThemeStyles(createStyles);

  return (
    <View style={styles.screen}>
      <ProgressHeader
        title="آپ کا استاد"
        stepLabel={model.stepLabel}
        progress={model.progressValue}
        onBack={model.actions.back}
        backButtonTestID="onboarding-back-button"
      />
      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
      >
        <UstadAvatar />
        <View style={styles.speechCard} testID="ustad-intro">
          <Text style={styles.greeting}>السلام علیکم!</Text>
          <Text style={styles.title}>میں آپ کا استاد ہوں</Text>
          <Text style={styles.body}>
            میں آپ کے ساتھ قدم بہ قدم چلوں گا اور آپ کو قرآن کی زبان — عربی —
            سکھاؤں گا۔ آپ کو صرف سیکھنے کا جذبہ رکھنا ہے، باقی راستہ میں دکھاؤں
            گا۔
          </Text>
        </View>
      </ScrollView>
      <ScreenFooter>
        <PrimaryButton
          testID="ustad-continue-button"
          label="چلیں شروع کریں"
          onPress={model.actions.continue}
        />
      </ScreenFooter>
    </View>
  );
}

const createStyles = ({ colors, shadows }: AppTheme) =>
  StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: colors.background,
    },
    scroll: {
      flexGrow: 1,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: spacing[4],
      paddingVertical: spacing[6],
    },
    speechCard: {
      width: '100%',
      borderRadius: radii.xl,
      backgroundColor: colors.background,
      borderWidth: 1,
      borderColor: colors.border,
      padding: spacing[5],
      ...shadows.sm,
    },
    greeting: {
      ...fontStyles.arabic.bold,
      color: colors.accent,
      fontSize: fontSize[16],
      lineHeight: arabicLineHeight(fontSize[16]),
      textAlign: 'center',
      writingDirection: 'rtl',
    },
    title: {
      ...fontStyles.arabic.bold,
      color: colors.primary,
      fontSize: fontSize[24],
      lineHeight: arabicLineHeight(fontSize[24]),
      textAlign: 'center',
      writingDirection: 'rtl',
      marginTop: spacing[2],
    },
    body: {
      ...fontStyles.arabic.regular,
      color: colors.neutral700,
      fontSize: fontSize[15],
      lineHeight: arabicLineHeight(fontSize[15]),
      textAlign: 'center',
      writingDirection: 'rtl',
      marginTop: spacing[3],
    },
  });
