import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { LanguageOptionCard } from '../../components/onboarding/LanguageOptionCard';
import { PrimaryButton } from '../../shared/components/PrimaryButton';
import { ProgressHeader } from '../../shared/components/ProgressHeader';
import { ScreenFooter } from '../../shared/components/ScreenFooter';
import {
  arabicLineHeight,
  fontStyles,
  fontSize,
  spacing,
} from '../../shared/theme/tokens';
import {
  useThemeStyles,
  type AppTheme,
} from '../../shared/theme/ThemeProvider';
import type { OnboardingViewModel } from '../../viewmodels/onboarding/useOnboardingViewModel';

interface LanguageSelectionPageProps {
  model: OnboardingViewModel;
}

export function LanguageSelectionPage({ model }: LanguageSelectionPageProps) {
  const { styles } = useThemeStyles(createStyles);

  return (
    <View style={styles.screen}>
      <ProgressHeader
        title="اپنی زبان منتخب کریں"
        stepLabel={model.stepLabel}
        progress={model.progressValue}
      />
      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.subtitle}>آپ کس زبان میں سیکھنا پسند کریں گے؟</Text>

        <View style={styles.list}>
          <LanguageOptionCard
            controlTestID="language-option-urdu"
            glyph="ا"
            name="اردو"
            description="اپنی مادری زبان میں سیکھیں"
            selected={model.state.language === 'urdu'}
            onPress={() => model.actions.selectLanguage('urdu')}
          />
          <LanguageOptionCard
            controlTestID="language-option-english"
            glyph="A"
            name="English"
            description="English coming soon"
            badge="جلد آ رہا ہے"
            script="latin"
            selected={false}
            disabled
          />
        </View>
      </ScrollView>
      <ScreenFooter>
        <PrimaryButton
          testID="language-continue-button"
          label="آگے بڑھیں"
          disabled={!model.isLanguageSelected}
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
    subtitle: {
      ...fontStyles.arabic.regular,
      color: colors.neutral700,
      fontSize: fontSize[15],
      lineHeight: arabicLineHeight(fontSize[15]),
      textAlign: 'right',
      writingDirection: 'rtl',
      marginBottom: spacing[5],
    },
    list: {
      gap: spacing[3],
    },
  });
