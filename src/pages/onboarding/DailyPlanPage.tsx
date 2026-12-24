import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { ChoiceRow } from '../../shared/components/ChoiceRow';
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

interface DailyPlanPageProps {
  model: OnboardingViewModel;
}

export function DailyPlanPage({ model }: DailyPlanPageProps) {
  const { styles } = useThemeStyles(createStyles);
  const dailyMinutes = model.profile.dailyMinutes;

  return (
    <View style={styles.screen}>
      <ProgressHeader
        title="آپ کا روزانہ کا معمول"
        stepLabel={model.stepLabel}
        progress={model.progressValue}
        onBack={model.actions.back}
        backButtonTestID="onboarding-back-button"
      />
      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.title}>آپ روزانہ کتنا وقت دے سکتے ہیں؟</Text>
        <Text style={styles.hint}>
          تھوڑا وقت بھی مستقل مزاجی کے ساتھ بہترین نتائج دیتا ہے
        </Text>

        <View style={styles.choiceList}>
          {model.dailyPlanOptions.map(option => (
            <ChoiceRow
              key={option.value}
              testID={`plan-option-${option.minutes}`}
              option={option}
              selected={dailyMinutes === option.minutes}
              onPress={() => model.actions.setDailyMinutes(option.minutes)}
            />
          ))}
        </View>

        {dailyMinutes != null && (
          <View style={styles.encouragement}>
            <Text style={styles.encouragementTitle}>
              بہت خوب، {model.profile.name.trim() || 'دوست'}!
            </Text>
            <Text style={styles.encouragementBody}>
              دن میں {toUrduDigits(dailyMinutes)} منٹ نکال کر آپ قرآن کی زبان کی
              مضبوط بنیاد رکھیں گے۔
            </Text>
          </View>
        )}
      </ScrollView>
      <ScreenFooter>
        <PrimaryButton
          testID="plan-continue-button"
          label="یہی معمول ہے"
          disabled={dailyMinutes == null}
          onPress={model.actions.continue}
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
    title: {
      ...fontStyles.arabic.bold,
      color: colors.primary,
      fontSize: fontSize[26],
      lineHeight: arabicLineHeight(fontSize[26]),
      textAlign: 'right',
      writingDirection: 'rtl',
    },
    hint: {
      ...fontStyles.arabic.regular,
      color: colors.neutral500,
      fontSize: fontSize[14],
      lineHeight: arabicLineHeight(fontSize[14]),
      textAlign: 'right',
      writingDirection: 'rtl',
      marginTop: spacing[1],
      marginBottom: spacing[5],
    },
    choiceList: {
      gap: spacing[3],
    },
    encouragement: {
      marginTop: spacing[5],
      borderRadius: radii.lg,
      backgroundColor: colors.accentSoft,
      borderWidth: 1,
      borderColor: colors.accentBorder,
      padding: spacing[4],
    },
    encouragementTitle: {
      ...fontStyles.arabic.bold,
      color: colors.primary,
      fontSize: fontSize[18],
      lineHeight: arabicLineHeight(fontSize[18]),
      textAlign: 'right',
      writingDirection: 'rtl',
    },
    encouragementBody: {
      ...fontStyles.arabic.regular,
      color: colors.neutral700,
      fontSize: fontSize[14],
      lineHeight: arabicLineHeight(fontSize[14]),
      textAlign: 'right',
      writingDirection: 'rtl',
      marginTop: spacing[2],
    },
  });
