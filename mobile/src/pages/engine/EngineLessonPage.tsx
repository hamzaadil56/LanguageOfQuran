import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  type ScrollViewInstance,
  View,
} from 'react-native';
import ActivityRenderer from '../../components/engine/ActivityRenderer';
import { CompletionToast } from '../../components/engine/CompletionToast';
import type { CompletionToastNotice } from '../../components/engine/CompletionToast';
import { ResultCelebration } from '../../components/engine/ResultCelebration';
import { HorizontalReveal } from '../../shared/components/HorizontalReveal';
import { ProgressHeader } from '../../shared/components/ProgressHeader';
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
import { pickLocalized } from '../../models/engine/types';
import { describeReveal } from '../../models/engine/reveal';
import { sectionCompletionNotice } from '../../models/engine/sectionNotice';
import { useEngineLessonViewModel } from '../../viewmodels/engine/useEngineLessonViewModel';

interface EngineLessonPageProps {
  lessonId: string;
  lessonTitle?: string;
  onBack: () => void;
}

const ACTIVITY_LABELS: Record<string, string> = {
  explanation: 'وضاحت',
  explore_collection: 'مطالعہ',
  mcq: 'کثیر الانتخاب',
  classification: 'درجہ بندی',
  matching: 'جوڑ ملائیں',
  listening: 'سماعت',
  speaking: 'تلاوت',
  fill_blank: 'خالی جگہ',
  ordering: 'ترتیب',
  diagram: 'نقشہ',
  image_question: 'تصویری سوال',
  word_selection: 'لفظ منتخب کریں',
  comparison: 'موازنہ',
  scenario: 'منظرنامہ',
};

export function EngineLessonPage({
  lessonId,
  lessonTitle,
  onBack,
}: EngineLessonPageProps) {
  const { colors, styles } = useThemeStyles(createStyles);
  const model = useEngineLessonViewModel(lessonId);
  const {
    loading,
    submitting,
    hintLoading,
    session,
    currentItem,
    attempt,
    result,
    hint,
    hintsRemaining,
    error,
    submit,
    advance,
    requestHint,
    restart,
  } = model;
  const scrollRef = useRef<ScrollViewInstance>(null);
  const [toast, setToast] = useState<CompletionToastNotice | null>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ y: 0, animated: false });
  }, [currentItem?.itemId]);

  const handleRestart = () => {
    setToast(null);
    void restart();
  };

  const handleAdvance = () => {
    if (currentItem && attempt) {
      const notice = sectionCompletionNotice(currentItem, attempt);
      if (notice) {
        setToast(notice);
      }
    }
    void advance();
  };

  const headerTitle =
    pickLocalized(session?.lessonTitle) || lessonTitle || 'سبق';
  const progressPercent = currentItem
    ? Math.max(0, Math.min(100, currentItem.progress.percent))
    : result
    ? 100
    : 0;
  const stepLabel = currentItem
    ? `${toUrduDigits(currentItem.progress.current)} / ${toUrduDigits(
        currentItem.progress.total,
      )}`
    : result
    ? 'مکمل'
    : '';

  let content: React.ReactNode = null;

  if (loading) {
    content = (
      <View style={styles.centered} testID="engine-lesson-loading">
        <ActivityIndicator size="large" color={colors.brand} />
        <Text style={styles.centerTitle}>سبق کھل رہا ہے…</Text>
      </View>
    );
  } else if (result) {
    content = (
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.resultContent}
        showsVerticalScrollIndicator={false}
      >
        <ResultCelebration result={result} />

        {result.concepts.length > 0 ? (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>تصورات میں مہارت</Text>
            {result.concepts.map(concept => (
              <View key={concept.id} style={styles.masteryRow}>
                <View style={styles.masteryHead}>
                  <Text style={styles.masteryTitle}>
                    {pickLocalized(concept.title)}
                  </Text>
                  <Text style={styles.masteryValue}>
                    {toUrduDigits(Math.round(concept.masteryScore * 100))}%
                  </Text>
                </View>
                <View style={styles.masteryTrack}>
                  <View
                    style={[
                      styles.masteryFill,
                      {
                        width: `${Math.max(
                          4,
                          Math.min(100, Math.round(concept.masteryScore * 100)),
                        )}%`,
                      },
                    ]}
                  />
                </View>
                <Text style={styles.masteryLevel}>{concept.masteryLevel}</Text>
              </View>
            ))}
          </View>
        ) : null}

        <View style={styles.resultActions}>
          <Pressable
            testID="engine-lesson-restart"
            accessibilityRole="button"
            onPress={handleRestart}
            style={({ pressed }) => [
              styles.primaryAction,
              pressed && styles.actionPressed,
            ]}
          >
            <Text style={styles.primaryActionText}>دوبارہ کوشش کریں</Text>
          </Pressable>
          <Pressable
            testID="engine-lesson-back"
            accessibilityRole="button"
            onPress={onBack}
            style={({ pressed }) => [
              styles.secondaryAction,
              pressed && styles.actionPressed,
            ]}
          >
            <Text style={styles.secondaryActionText}>کورس پر واپس</Text>
          </Pressable>
        </View>
      </ScrollView>
    );
  } else if (!session || !currentItem) {
    content = (
      <View style={styles.centered} testID="engine-lesson-error">
        <Text style={styles.errorEmoji}>⚠️</Text>
        <Text style={styles.centerTitle}>سبق لوڈ نہیں ہو سکا</Text>
        <Text style={styles.centerBody}>
          {error ?? 'کوئی فعال سوال دستیاب نہیں۔'}
        </Text>
        <Pressable
          testID="engine-lesson-retry"
          accessibilityRole="button"
          onPress={handleRestart}
          style={styles.primaryAction}
        >
          <Text style={styles.primaryActionText}>دوبارہ کوشش کریں</Text>
        </Pressable>
        <Pressable
          testID="engine-lesson-back"
          accessibilityRole="button"
          onPress={onBack}
          style={styles.secondaryAction}
        >
          <Text style={styles.secondaryActionText}>کورس پر واپس</Text>
        </Pressable>
      </View>
    );
  } else {
    const feedback = attempt?.feedback;
    const revealLines = feedback?.correctAnswerReveal
      ? describeReveal(
          currentItem.activityType,
          feedback.correctAnswerReveal,
          currentItem.publicPayload,
        )
      : [];
    const incorrect =
      feedback?.kind === 'incorrect' ||
      (attempt ? attempt.correct === false : false);
    const retrySameItem =
      Boolean(attempt) &&
      !attempt?.result &&
      attempt?.nextItem?.itemId === currentItem.itemId;

    content = (
      <ScrollView
        ref={scrollRef}
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <HorizontalReveal
          key={`${currentItem.itemId}:${currentItem.attemptNumber}`}
          testID="engine-item-reveal"
        >
          <View style={styles.itemStack} testID="engine-item-stack">
            {currentItem.section ? (
              <View style={styles.sectionRow}>
                <Text style={styles.sectionIcon}>{currentItem.section.icon}</Text>
                <Text style={styles.sectionTitle}>
                  {pickLocalized(currentItem.section.title)}
                </Text>
              </View>
            ) : null}

            <View style={styles.metaRow}>
              <View style={styles.typeBadge} testID="engine-type-badge">
                <Text style={styles.typeBadgeText}>
                  {ACTIVITY_LABELS[currentItem.activityType] ??
                    currentItem.activityType}
                </Text>
              </View>
              {currentItem.attemptNumber > 1 ? (
                <View style={styles.attemptBadge}>
                  <Text style={styles.attemptBadgeText}>
                    کوشش {toUrduDigits(currentItem.attemptNumber)}
                  </Text>
                </View>
              ) : null}
              <Text style={styles.metaText}>
                مشکل: {toUrduDigits(currentItem.meta.difficulty)} / ۵
              </Text>
            </View>

            <View style={styles.promptBlock}>
              <Text style={styles.prompt} testID="engine-prompt">
                {pickLocalized(currentItem.prompt)}
              </Text>
              {currentItem.instructions ? (
                <Text style={styles.instructions}>
                  {pickLocalized(currentItem.instructions)}
                </Text>
              ) : null}
            </View>

            <View style={styles.activityCard}>
              <ActivityRenderer
                key={`${currentItem.itemId}:${currentItem.attemptNumber}`}
                item={currentItem}
                disabled={submitting || Boolean(attempt)}
                onSubmit={response => {
                  submit(response);
                }}
              />
            </View>

            {submitting && !attempt ? (
              <View style={styles.statusRow}>
                <ActivityIndicator size="small" color={colors.brand} />
                <Text style={styles.metaText}>جواب جمع ہو رہا ہے…</Text>
              </View>
            ) : null}

            {hint ? (
              <View style={styles.hintCard} testID="engine-hint">
                <Text style={styles.hintLabel}>💡 اشارہ</Text>
                <Text style={styles.hintText}>{pickLocalized(hint)}</Text>
              </View>
            ) : null}
          </View>
        </HorizontalReveal>

        {error ? (
          <View style={styles.errorCard}>
            <Text style={styles.errorCardText}>⚠ {error}</Text>
          </View>
        ) : null}

        {attempt && feedback ? (
          <HorizontalReveal
            key={attempt.attemptId}
            testID="engine-feedback-reveal"
          >
            <View
              testID="engine-feedback"
              style={[
                styles.feedbackCard,
                incorrect ? styles.feedbackIncorrect : styles.feedbackCorrect,
              ]}
            >
              <Text
                style={[
                  styles.feedbackTitle,
                  incorrect
                    ? styles.feedbackTitleWrong
                    : styles.feedbackTitleCorrect,
                ]}
              >
                {incorrect
                  ? 'دوبارہ کوشش کریں'
                  : attempt.correct
                  ? 'بہت خوب! درست جواب'
                  : 'جائزہ'}
              </Text>
              {feedback.message ? (
                <Text style={styles.feedbackMessage}>
                  {pickLocalized(feedback.message)}
                </Text>
              ) : null}
              {feedback.explanation ? (
                <Text style={styles.feedbackExplanation}>
                  {pickLocalized(feedback.explanation)}
                </Text>
              ) : null}
              {revealLines.length > 0 ? (
                <View style={styles.revealBox}>
                  <Text style={styles.revealLabel}>درست جواب</Text>
                  {revealLines.map((line, index) => (
                    <Text key={index} style={styles.revealLine}>
                      • {line}
                    </Text>
                  ))}
                </View>
              ) : null}
              {attempt.recommendation ? (
                <View style={styles.recommendationBox}>
                  <Text style={styles.recommendationLabel}>
                    📌 سفارش · {attempt.recommendation.reasonCode}
                  </Text>
                  <Text style={styles.recommendationText}>
                    {pickLocalized(attempt.recommendation.explanation)}
                  </Text>
                </View>
              ) : null}
              {attempt.masteryUpdates.length > 0 ? (
                <View style={styles.masteryUpdates}>
                  {attempt.masteryUpdates.map(update => (
                    <Text
                      key={update.conceptId}
                      style={styles.masteryUpdateText}
                    >
                      {pickLocalized(update.conceptTitle)}:{' '}
                      {toUrduDigits(Math.round(update.masteryScore * 100))}% ·{' '}
                      {update.masteryLevel}
                    </Text>
                  ))}
                </View>
              ) : null}
            </View>
          </HorizontalReveal>
        ) : null}

        <View style={styles.footerRow}>
          {!attempt && hintsRemaining > 0 ? (
            <Pressable
              testID="engine-hint-button"
              accessibilityRole="button"
              accessibilityLabel="اشارہ طلب کریں"
              disabled={hintLoading || submitting}
              onPress={requestHint}
              style={({ pressed }) => [
                styles.hintButton,
                (hintLoading || submitting) && styles.actionDisabled,
                pressed && styles.actionPressed,
              ]}
            >
              <Text style={styles.hintButtonText}>
                💡 اشارہ ({toUrduDigits(hintsRemaining)})
              </Text>
            </Pressable>
          ) : null}

          {attempt ? (
            <Pressable
              testID="engine-next-button"
              accessibilityRole="button"
              onPress={handleAdvance}
              disabled={submitting}
              style={({ pressed }) => [
                styles.primaryAction,
                styles.flexAction,
                submitting && styles.actionDisabled,
                pressed && styles.actionPressed,
              ]}
            >
              <Text style={styles.primaryActionText}>
                {attempt.result
                  ? 'نتائج دیکھیں'
                  : retrySameItem
                  ? 'پھر کوشش کریں'
                  : 'اگلا سوال →'}
              </Text>
            </Pressable>
          ) : null}
        </View>
      </ScrollView>
    );
  }

  return (
    <View style={styles.screen} testID="engine-lesson-screen">
      <ProgressHeader
        title={headerTitle}
        stepLabel={stepLabel}
        progress={progressPercent / 100}
        onBack={onBack}
        backButtonTestID="engine-lesson-exit"
      />
      {content}
      {toast ? (
        <CompletionToast
          key={toast.id}
          notice={toast}
          onDismiss={() => setToast(null)}
        />
      ) : null}
    </View>
  );
}

const createStyles = ({ colors }: AppTheme) =>
  StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: colors.canvas,
    },
    spinner: {
      color: colors.brand,
    },
    scroll: {
      flex: 1,
    },
    content: {
      padding: spacing[4],
      paddingBottom: spacing[10],
      gap: spacing[4],
    },
    resultContent: {
      padding: spacing[4],
      paddingBottom: spacing[10],
      gap: spacing[4],
    },
    itemStack: {
      gap: spacing[4],
    },
    centered: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      padding: spacing[6],
      gap: spacing[3],
    },
    centerTitle: {
      ...fontStyles.arabic.bold,
      color: colors.onCanvas,
      fontSize: fontSize[20],
      lineHeight: arabicLineHeight(fontSize[20]),
      textAlign: 'center',
      writingDirection: 'rtl',
    },
    centerBody: {
      ...fontStyles.arabic.regular,
      color: colors.onCanvasMuted,
      fontSize: fontSize[14],
      lineHeight: arabicLineHeight(fontSize[14]),
      textAlign: 'center',
      writingDirection: 'rtl',
    },
    errorEmoji: {
      fontSize: fontSize[32],
    },
    sectionRow: {
      flexDirection: 'row-reverse',
      alignItems: 'center',
      gap: spacing[2],
    },
    sectionIcon: {
      fontSize: fontSize[16],
    },
    sectionTitle: {
      ...fontStyles.arabicLabel.semibold,
      color: colors.onCanvasMuted,
      fontSize: fontSize[13],
      lineHeight: arabicLineHeight(fontSize[13]),
      writingDirection: 'rtl',
    },
    metaRow: {
      flexDirection: 'row-reverse',
      alignItems: 'center',
      flexWrap: 'wrap',
      gap: spacing[2],
    },
    typeBadge: {
      backgroundColor: colors.brand,
      borderRadius: radii.full,
      paddingHorizontal: spacing[3],
      paddingVertical: 4,
    },
    typeBadgeText: {
      ...fontStyles.arabicLabel.semibold,
      color: colors.onPrimary,
      fontSize: fontSize[12],
      lineHeight: arabicLineHeight(fontSize[12]),
      writingDirection: 'rtl',
    },
    attemptBadge: {
      backgroundColor: colors.accentSoft,
      borderRadius: radii.full,
      paddingHorizontal: spacing[3],
      paddingVertical: 4,
    },
    attemptBadgeText: {
      ...fontStyles.arabicLabel.semibold,
      color: colors.onCanvas,
      fontSize: fontSize[12],
      lineHeight: arabicLineHeight(fontSize[12]),
      writingDirection: 'rtl',
    },
    metaText: {
      ...fontStyles.arabicLabel.regular,
      color: colors.onCanvasMuted,
      fontSize: fontSize[12],
      lineHeight: arabicLineHeight(fontSize[12]),
      writingDirection: 'rtl',
    },
    promptBlock: {
      gap: spacing[1],
    },
    prompt: {
      ...fontStyles.arabic.bold,
      color: colors.onCanvas,
      fontSize: fontSize[22],
      lineHeight: arabicLineHeight(fontSize[22]) + 4,
      writingDirection: 'rtl',
      textAlign: 'right',
    },
    instructions: {
      ...fontStyles.arabic.regular,
      color: colors.onCanvasMuted,
      fontSize: fontSize[14],
      lineHeight: arabicLineHeight(fontSize[14]),
      writingDirection: 'rtl',
      textAlign: 'right',
    },
    activityCard: {
      backgroundColor: colors.canvasSurface,
      borderRadius: radii.xl,
      borderWidth: 1,
      borderColor: colors.canvasBorder,
      padding: spacing[4],
    },
    statusRow: {
      flexDirection: 'row-reverse',
      alignItems: 'center',
      justifyContent: 'center',
      gap: spacing[2],
    },
    hintCard: {
      backgroundColor: colors.accentSoft,
      borderRadius: radii.lg,
      borderWidth: 1,
      borderColor: colors.accentBorder,
      padding: spacing[3],
      gap: spacing[1],
    },
    hintLabel: {
      ...fontStyles.arabic.bold,
      color: colors.onCanvas,
      fontSize: fontSize[13],
      lineHeight: arabicLineHeight(fontSize[13]),
      writingDirection: 'rtl',
      textAlign: 'right',
    },
    hintText: {
      ...fontStyles.arabic.regular,
      color: colors.onCanvas,
      fontSize: fontSize[15],
      lineHeight: arabicLineHeight(fontSize[15]),
      writingDirection: 'rtl',
      textAlign: 'right',
    },
    errorCard: {
      backgroundColor: colors.wrongSoft,
      borderRadius: radii.lg,
      borderWidth: 1,
      borderColor: colors.wrongBorder,
      padding: spacing[3],
    },
    errorCardText: {
      ...fontStyles.arabic.semibold,
      color: colors.wrong,
      fontSize: fontSize[13],
      lineHeight: arabicLineHeight(fontSize[13]),
      writingDirection: 'rtl',
      textAlign: 'right',
    },
    feedbackCard: {
      borderRadius: radii.xl,
      borderWidth: 1.5,
      padding: spacing[4],
      gap: spacing[2],
    },
    feedbackCorrect: {
      backgroundColor: colors.correctSoft,
      borderColor: colors.correctBorder,
    },
    feedbackIncorrect: {
      backgroundColor: colors.wrongSoft,
      borderColor: colors.wrongBorder,
    },
    feedbackTitle: {
      ...fontStyles.arabic.bold,
      fontSize: fontSize[18],
      lineHeight: arabicLineHeight(fontSize[18]),
      writingDirection: 'rtl',
      textAlign: 'right',
    },
    feedbackTitleCorrect: {
      color: colors.correct,
    },
    feedbackTitleWrong: {
      color: colors.neutral700,
    },
    feedbackMessage: {
      ...fontStyles.arabic.semibold,
      color: colors.onCanvas,
      fontSize: fontSize[15],
      lineHeight: arabicLineHeight(fontSize[15]),
      writingDirection: 'rtl',
      textAlign: 'right',
    },
    feedbackExplanation: {
      ...fontStyles.arabic.regular,
      color: colors.onCanvas,
      fontSize: fontSize[14],
      lineHeight: arabicLineHeight(fontSize[14]) + 2,
      writingDirection: 'rtl',
      textAlign: 'right',
    },
    revealBox: {
      backgroundColor: colors.canvasSurface,
      borderRadius: radii.lg,
      padding: spacing[3],
      gap: 3,
    },
    revealLabel: {
      ...fontStyles.arabic.semibold,
      color: colors.onCanvasMuted,
      fontSize: fontSize[12],
      lineHeight: arabicLineHeight(fontSize[12]),
      writingDirection: 'rtl',
      textAlign: 'right',
    },
    revealLine: {
      ...fontStyles.arabic.semibold,
      color: colors.onCanvas,
      fontSize: fontSize[15],
      lineHeight: arabicLineHeight(fontSize[15]),
      writingDirection: 'rtl',
      textAlign: 'right',
    },
    recommendationBox: {
      backgroundColor: colors.canvasSurface,
      borderRadius: radii.lg,
      padding: spacing[3],
      gap: 2,
    },
    recommendationLabel: {
      ...fontStyles.arabicLabel.semibold,
      color: colors.onCanvasMuted,
      fontSize: fontSize[12],
      lineHeight: arabicLineHeight(fontSize[12]),
      writingDirection: 'rtl',
      textAlign: 'right',
    },
    recommendationText: {
      ...fontStyles.arabic.regular,
      color: colors.onCanvas,
      fontSize: fontSize[14],
      lineHeight: arabicLineHeight(fontSize[14]),
      writingDirection: 'rtl',
      textAlign: 'right',
    },
    masteryUpdates: {
      gap: 2,
    },
    masteryUpdateText: {
      ...fontStyles.arabicLabel.regular,
      color: colors.onCanvasMuted,
      fontSize: fontSize[12],
      lineHeight: arabicLineHeight(fontSize[12]),
      writingDirection: 'rtl',
      textAlign: 'right',
    },
    footerRow: {
      flexDirection: 'row-reverse',
      alignItems: 'center',
      gap: spacing[3],
    },
    flexAction: {
      flex: 1,
    },
    hintButton: {
      minHeight: 50,
      borderRadius: radii.lg,
      borderWidth: 1.5,
      borderColor: colors.accentBorder,
      backgroundColor: colors.canvasSurface,
      paddingHorizontal: spacing[4],
      alignItems: 'center',
      justifyContent: 'center',
    },
    hintButtonText: {
      ...fontStyles.arabic.semibold,
      color: colors.onCanvas,
      fontSize: fontSize[14],
      lineHeight: arabicLineHeight(fontSize[14]),
      writingDirection: 'rtl',
    },
    primaryAction: {
      minHeight: 52,
      borderRadius: radii.lg,
      backgroundColor: colors.accent,
      paddingHorizontal: spacing[5],
      alignItems: 'center',
      justifyContent: 'center',
    },
    primaryActionText: {
      ...fontStyles.arabic.bold,
      color: colors.onAccent,
      fontSize: fontSize[16],
      lineHeight: arabicLineHeight(fontSize[16]),
      writingDirection: 'rtl',
    },
    secondaryAction: {
      minHeight: 52,
      borderRadius: radii.lg,
      borderWidth: 1.5,
      borderColor: colors.canvasBorder,
      backgroundColor: colors.canvasSurface,
      paddingHorizontal: spacing[5],
      alignItems: 'center',
      justifyContent: 'center',
    },
    secondaryActionText: {
      ...fontStyles.arabic.semibold,
      color: colors.onCanvas,
      fontSize: fontSize[16],
      lineHeight: arabicLineHeight(fontSize[16]),
      writingDirection: 'rtl',
    },
    actionPressed: {
      opacity: 0.86,
    },
    actionDisabled: {
      opacity: 0.55,
    },
    card: {
      backgroundColor: colors.canvasSurface,
      borderRadius: radii.xl,
      borderWidth: 1,
      borderColor: colors.canvasBorder,
      padding: spacing[4],
      gap: spacing[3],
    },
    cardTitle: {
      ...fontStyles.arabic.bold,
      color: colors.onCanvas,
      fontSize: fontSize[16],
      lineHeight: arabicLineHeight(fontSize[16]),
      writingDirection: 'rtl',
      textAlign: 'right',
    },
    masteryRow: {
      gap: 3,
    },
    masteryHead: {
      flexDirection: 'row-reverse',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    masteryTitle: {
      ...fontStyles.arabic.semibold,
      color: colors.onCanvas,
      fontSize: fontSize[14],
      lineHeight: arabicLineHeight(fontSize[14]),
      writingDirection: 'rtl',
    },
    masteryValue: {
      ...fontStyles.sans.bold,
      color: colors.onCanvas,
      fontSize: fontSize[13],
      lineHeight: bodyLineHeight(fontSize[13]),
    },
    masteryTrack: {
      height: 8,
      borderRadius: radii.full,
      backgroundColor: colors.canvasSurfaceStrong,
      overflow: 'hidden',
    },
    masteryFill: {
      alignSelf: 'flex-end',
      height: '100%',
      borderRadius: radii.full,
      backgroundColor: colors.accent,
    },
    masteryLevel: {
      ...fontStyles.sans.regular,
      color: colors.onCanvasMuted,
      fontSize: fontSize[12],
      textAlign: 'right',
    },
    resultActions: {
      gap: spacing[3],
    },
  });

export default EngineLessonPage;
