import React from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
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
import type { OnboardingViewModel } from '../../viewmodels/onboarding/useOnboardingViewModel';

interface QuestionsPageProps {
  model: OnboardingViewModel;
}

export function QuestionsPage({ model }: QuestionsPageProps) {
  const { colors, styles } = useThemeStyles(createStyles);
  const question = model.currentQuestion;
  if (!question) {
    return null;
  }

  return (
    <View style={styles.screen}>
      <ProgressHeader
        title="آئیے آپ کو جانیں"
        stepLabel={model.stepLabel}
        progress={model.progressValue}
        onBack={model.actions.back}
        backButtonTestID="onboarding-back-button"
      />
      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.title}>{question.title}</Text>
        <Text style={styles.hint}>{question.hint}</Text>

        {question.kind === 'choice' ? (
          <View style={styles.choiceList}>
            {question.choices?.map(option => (
              <ChoiceRow
                key={option.value}
                testID={`question-option-${option.value}`}
                option={option}
                selected={model.selectedAnswer === option.value}
                onPress={() => model.actions.setAnswer(option.value)}
              />
            ))}
          </View>
        ) : (
          <TextInput
            testID="question-input"
            value={model.textAnswer}
            onChangeText={model.actions.setAnswer}
            placeholder={question.placeholder}
            placeholderTextColor={colors.mutedForeground}
            keyboardType={question.kind === 'number' ? 'number-pad' : 'default'}
            returnKeyType="done"
            style={styles.input}
          />
        )}
      </ScrollView>
      <ScreenFooter>
        <PrimaryButton
          testID="question-continue-button"
          label={model.isLastQuestion ? 'آگے بڑھیں' : 'اگلا سوال'}
          disabled={!model.isQuestionAnswered}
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
    input: {
      minHeight: 56,
      borderRadius: radii.md,
      borderWidth: 1.5,
      borderColor: colors.border,
      backgroundColor: colors.background,
      paddingHorizontal: spacing[4],
      ...fontStyles.arabic.regular,
      color: colors.primary,
      fontSize: fontSize[16],
      lineHeight: arabicLineHeight(fontSize[16]),
      textAlign: 'right',
      writingDirection: 'rtl',
    },
  });
