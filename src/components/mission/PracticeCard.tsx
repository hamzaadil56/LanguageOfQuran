import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { GateQuestion } from '../../models/mission';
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
import { MissionAudioButton } from './MissionAudioButton';

interface AnswerOptionProps {
  option: GateQuestion['options'][number];
  selected: boolean;
  submitted: boolean;
  correct: boolean;
  onPress: () => void;
}

function AnswerOption({
  option,
  selected,
  submitted,
  correct,
  onPress,
}: AnswerOptionProps) {
  const { styles } = useThemeStyles(createStyles);
  const showCorrect = submitted && correct;
  const showWrong = submitted && selected && !correct;

  return (
    <Pressable
      testID={`gate-option-${option.id}`}
      accessibilityRole="button"
      accessibilityState={{ selected, disabled: submitted }}
      disabled={submitted}
      onPress={onPress}
      style={({ pressed }) => [
        styles.answerOption,
        option.variant === 'glyph' && styles.answerOptionGlyph,
        selected && !submitted && styles.answerOptionSelected,
        showCorrect && styles.answerOptionCorrect,
        showWrong && styles.answerOptionWrong,
        pressed && !submitted && styles.answerOptionPressed,
      ]}
    >
      <Text
        style={[
          option.variant === 'glyph' ? styles.answerGlyph : styles.answerText,
          showCorrect && styles.answerTextCorrect,
          showWrong && styles.answerTextWrong,
        ]}
      >
        {option.label}
      </Text>
      {submitted && (
        <Text
          style={[
            styles.answerIndicator,
            showCorrect && styles.answerTextCorrect,
            showWrong && styles.answerTextWrong,
          ]}
        >
          {showCorrect ? '✓' : showWrong ? '×' : ''}
        </Text>
      )}
    </Pressable>
  );
}

interface PracticeCardProps {
  question: GateQuestion;
  selectedOptionId: string | null;
  submitted: boolean;
  onSelect: (optionId: string) => void;
}

export function PracticeCard({
  question,
  selectedOptionId,
  submitted,
  onSelect,
}: PracticeCardProps) {
  const { styles } = useThemeStyles(createStyles);
  const correct = selectedOptionId === question.correctOptionId;

  return (
    <View style={styles.card}>
      {question.audioKey && (
        <View style={styles.listenPrompt}>
          <Text style={styles.listenPromptText}>تلفظ سنیں</Text>
          <MissionAudioButton audioKey={question.audioKey} />
        </View>
      )}
      {question.display && (
        <View style={styles.displayGlyphWrap}>
          <Text style={styles.displayGlyph}>{question.display}</Text>
        </View>
      )}
      <Text style={styles.prompt}>{question.prompt}</Text>
      <View style={styles.answerList}>
        {question.options.map(option => (
          <AnswerOption
            key={option.id}
            option={option}
            selected={selectedOptionId === option.id}
            submitted={submitted}
            correct={option.id === question.correctOptionId}
            onPress={() => onSelect(option.id)}
          />
        ))}
      </View>
      {submitted && (
        <View
          style={[
            styles.feedbackBox,
            correct ? styles.feedbackBoxCorrect : styles.feedbackBoxWrong,
          ]}
        >
          <Text
            style={[
              styles.feedbackTitle,
              correct ? styles.feedbackTitleCorrect : styles.feedbackTitleWrong,
            ]}
          >
            {correct ? 'درست جواب!' : 'دوبارہ غور کریں'}
          </Text>
          <Text style={styles.feedbackBody}>{question.explanation}</Text>
        </View>
      )}
    </View>
  );
}

const createStyles = ({ colors, shadows }: AppTheme) =>
  StyleSheet.create({
    card: {
      backgroundColor: colors.background,
      borderRadius: radii.xl,
      borderWidth: 1,
      borderColor: colors.border,
      padding: spacing[4],
      ...shadows.sm,
    },
    listenPrompt: {
      flexDirection: 'row-reverse',
      alignItems: 'center',
      justifyContent: 'space-between',
      backgroundColor: colors.neutralSurface,
      borderRadius: radii.lg,
      padding: spacing[3],
      marginBottom: spacing[3],
    },
    listenPromptText: {
      ...fontStyles.arabic.bold,
      color: colors.primary,
      fontSize: fontSize[16],
      lineHeight: arabicLineHeight(fontSize[16]),
      writingDirection: 'rtl',
    },
    displayGlyphWrap: {
      width: 104,
      height: 104,
      borderRadius: radii.xl,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.accentSoft,
      borderWidth: 2,
      borderColor: colors.accentBorder,
      alignSelf: 'center',
      marginBottom: spacing[3],
    },
    displayGlyph: {
      ...fontStyles.arabic.bold,
      color: colors.primary,
      fontSize: fontSize[36],
      lineHeight: arabicLineHeight(fontSize[36]),
    },
    prompt: {
      ...fontStyles.arabic.bold,
      color: colors.primary,
      fontSize: fontSize[24],
      lineHeight: arabicLineHeight(fontSize[24]),
      textAlign: 'right',
      writingDirection: 'rtl',
      marginBottom: spacing[3],
    },
    answerList: {
      gap: spacing[2],
    },
    answerOption: {
      minHeight: 60,
      flexDirection: 'row-reverse',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: spacing[4],
      paddingVertical: spacing[2],
      borderRadius: radii.lg,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.background,
    },
    answerOptionGlyph: {
      minHeight: 68,
    },
    answerOptionSelected: {
      borderColor: colors.accent,
      backgroundColor: colors.accentSoft,
    },
    answerOptionCorrect: {
      borderColor: colors.primary,
      backgroundColor: colors.primarySoft,
    },
    answerOptionWrong: {
      borderColor: colors.neutral700,
      backgroundColor: colors.neutralSurfaceStrong,
    },
    answerOptionPressed: {
      backgroundColor: colors.neutralSurface,
    },
    answerGlyph: {
      flex: 1,
      ...fontStyles.arabic.bold,
      color: colors.primary,
      fontSize: fontSize[32],
      lineHeight: arabicLineHeight(fontSize[32]),
      textAlign: 'right',
    },
    answerText: {
      flex: 1,
      ...fontStyles.arabic.semibold,
      color: colors.primary,
      fontSize: fontSize[20],
      lineHeight: arabicLineHeight(fontSize[20]),
      textAlign: 'right',
      writingDirection: 'rtl',
    },
    answerIndicator: {
      width: 29,
      textAlign: 'right',
      ...fontStyles.sans.semibold,
      color: colors.neutral500,
      fontSize: fontSize[22],
      lineHeight: bodyLineHeight(fontSize[22]),
    },
    answerTextCorrect: {
      color: colors.primary,
    },
    answerTextWrong: {
      color: colors.neutral700,
    },
    feedbackBox: {
      marginTop: spacing[3],
      borderRadius: radii.lg,
      padding: spacing[3],
      borderWidth: 1,
    },
    feedbackBoxCorrect: {
      backgroundColor: colors.correctSoft,
      borderColor: colors.correctBorder,
    },
    feedbackBoxWrong: {
      backgroundColor: colors.wrongSoft,
      borderColor: colors.wrongBorder,
    },
    feedbackTitle: {
      ...fontStyles.arabic.bold,
      fontSize: fontSize[18],
      lineHeight: arabicLineHeight(fontSize[18]),
      textAlign: 'right',
      writingDirection: 'rtl',
    },
    feedbackTitleCorrect: {
      color: colors.correct,
    },
    feedbackTitleWrong: {
      color: colors.wrong,
    },
    feedbackBody: {
      ...fontStyles.arabic.regular,
      color: colors.primary,
      fontSize: fontSize[14],
      lineHeight: arabicLineHeight(fontSize[14]),
      textAlign: 'right',
      writingDirection: 'rtl',
      marginTop: spacing[1],
    },
  });
