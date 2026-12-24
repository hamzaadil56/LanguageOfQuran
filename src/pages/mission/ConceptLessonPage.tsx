import React, { useEffect, useRef } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  type ScrollViewInstance,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ConceptIntro } from '../../components/mission/ConceptIntro';
import { HarakatLesson } from '../../components/mission/HarakatLesson';
import { LetterGridLesson } from '../../components/mission/LetterGridLesson';
import { PracticeCard } from '../../components/mission/PracticeCard';
import type { ConceptStationDefinition } from '../../models/mission';
import { HorizontalReveal } from '../../shared/components/HorizontalReveal';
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
import { usePronunciationPlayer } from '../../viewmodels/audio/useAudioViewModel';
import { getStationShortTitle } from '../../viewmodels/mission/missionPresentation';
import { useConceptLessonViewModel } from '../../viewmodels/mission/useConceptLessonViewModel';

interface ConceptLessonPageProps {
  station: ConceptStationDefinition;
  onComplete: () => void;
  onExit: () => void;
}

export function ConceptLessonPage({
  station,
  onComplete,
  onExit,
}: ConceptLessonPageProps) {
  const insets = useSafeAreaInsets();
  const { styles } = useThemeStyles(createStyles);
  const scrollRef = useRef<ScrollViewInstance>(null);
  const playPronunciation = usePronunciationPlayer();
  const model = useConceptLessonViewModel({
    station,
    onComplete,
    onExit,
  });

  useEffect(() => {
    scrollRef.current?.scrollTo({ y: 0, animated: false });
  }, [model.stepIndex]);

  return (
    <View style={styles.screen}>
      <ProgressHeader
        title={getStationShortTitle(station)}
        stepLabel={model.stepLabel}
        progress={model.progress}
        onBack={model.actions.exit}
        backButtonTestID="exit-station-button"
        backAccessibilityLabel="کورس کے نقشے پر جائیں"
      />

      <ScrollView
        ref={scrollRef}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.flowScroll,
          model.step.kind === 'intro' && styles.introFlowScroll,
          { paddingBottom: 120 + insets.bottom },
        ]}
      >
        <HorizontalReveal key={`${station.id}-${model.stepIndex}`}>
          {model.step.kind === 'intro' && (
            <ConceptIntro
              station={station}
              introAudio={model.introAudio}
              onPlayAudio={playPronunciation}
            />
          )}

          {model.step.kind === 'explore' && (
            <View style={styles.exploreStep}>
              <Text style={styles.eyebrow}>ٹیپ کریں، سنیں اور سیکھیں</Text>
              <View style={styles.whiteCard}>
                {station.display.type === 'letter_grid' ? (
                  <LetterGridLesson
                    letters={station.display.letters}
                    caption={station.display.caption}
                  />
                ) : (
                  <HarakatLesson
                    items={station.display.items}
                    caption={station.display.caption}
                  />
                )}
              </View>
            </View>
          )}

          {model.step.kind === 'practice' && (
            <PracticeCard
              question={model.step.question}
              selectedOptionId={model.selectedOptionId}
              submitted={model.submitted}
              onSelect={model.actions.selectOption}
            />
          )}
        </HorizontalReveal>
      </ScrollView>

      <ScreenFooter overlay>
        <PrimaryButton
          testID="topic-next-button"
          label={model.primaryButton.label}
          disabled={model.primaryButton.disabled}
          onPress={model.primaryButton.onPress}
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
    flowScroll: {
      paddingHorizontal: spacing[4],
      paddingTop: spacing[5],
    },
    introFlowScroll: {
      flexGrow: 1,
      justifyContent: 'center',
      paddingTop: spacing[2],
    },
    exploreStep: {
      gap: spacing[2],
    },
    eyebrow: {
      ...fontStyles.arabicLabel.bold,
      color: colors.primary,
      fontSize: fontSize[12],
      lineHeight: arabicLineHeight(fontSize[12]),
      textAlign: 'center',
      writingDirection: 'rtl',
      marginBottom: spacing[2],
    },
    whiteCard: {
      backgroundColor: colors.background,
      borderRadius: radii.xl,
      borderWidth: 1,
      borderColor: colors.border,
      padding: spacing[4],
      ...shadows.sm,
    },
  });
