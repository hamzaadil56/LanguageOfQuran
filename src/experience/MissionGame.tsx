import React, {
  useCallback,
  useEffect,
  useReducer,
  useRef,
  useState,
} from 'react';
import {
  Animated,
  Easing,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  type ScrollViewInstance,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAudioPlayer } from 'expo-audio';
import { AUDIO_SOURCES } from '../content/audioSources';
import { HURUF_AL_HIJJA_MISSION } from '../content/missionCatalog';
import {
  arabicLineHeight,
  bodyLineHeight,
  colors,
  fontStyles,
  fontSize,
  radii,
  shadows,
  spacing,
} from '../design/tokens';
import {
  createInitialMissionState,
  getCurrentGateQuestion,
  getGateScore,
  missionReducer,
  type AssessmentStationDefinition,
  type AudioKey,
  type ConceptStationDefinition,
  type GateQuestion,
  type HarakaCard,
  type LetterCard,
  type MissionAction,
  type MissionDefinition,
  type MissionState,
  type MissionStationDefinition,
  type StationStatus,
} from '../domain/mission';

const urduDigits = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];

function toUrduDigits(value: number | string): string {
  return String(value).replace(/\d/g, digit => urduDigits[Number(digit)]);
}

function stationShortTitle(station: MissionStationDefinition): string {
  if (station.kind === 'assessment') {
    return 'دروازۂ امتحان';
  }
  return station.viewId === 'letter_grid' ? 'حروفِ ہجاء' : 'حرکات';
}

function stationIcon(station: MissionStationDefinition): string {
  if (station.kind === 'assessment') {
    return '✦';
  }
  return station.viewId === 'letter_grid' ? 'ا' : 'بَ';
}

function PrimaryButton({
  label,
  onPress,
  disabled = false,
  testID,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  testID?: string;
}) {
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.primaryButton,
        disabled && styles.primaryButtonDisabled,
        pressed && !disabled && styles.primaryButtonPressed,
      ]}
    >
      <Text style={styles.primaryButtonText}>{label}</Text>
      <Text
        style={[
          styles.primaryButtonArrow,
          disabled && styles.primaryButtonArrowDisabled,
        ]}
      >
        ←
      </Text>
    </Pressable>
  );
}

function AudioButton({
  audioKey,
  compact = false,
}: {
  audioKey: AudioKey;
  compact?: boolean;
}) {
  const player = useAudioPlayer(AUDIO_SOURCES[audioKey], {
    updateInterval: 1000,
  });

  const handlePlay = () => {
    if (player.currentTime > 0.02) {
      player
        .seekTo(0)
        .then(() => player.play())
        .catch(() => player.play());
      return;
    }
    player.play();
  };

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="تلفظ سنیں"
      onPress={handlePlay}
      style={({ pressed }) => [
        styles.audioButton,
        compact && styles.audioButtonCompact,
        pressed && styles.audioButtonPressed,
      ]}
    >
      <Text style={styles.audioIcon}>♪</Text>
      <Text style={styles.audioButtonText}>سنیں</Text>
    </Pressable>
  );
}

function usePronunciationPlayer() {
  const player = useAudioPlayer(null, {
    updateInterval: 1000,
  });

  return useCallback(
    (audioKey: AudioKey) => {
      player.replace(AUDIO_SOURCES[audioKey]);
      player.play();
    },
    [player],
  );
}

function MissionHeader({
  mission,
  state,
}: {
  mission: MissionDefinition;
  state: MissionState;
}) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
      <View style={styles.headerCircleOne} />
      <View style={styles.headerCircleTwo} />
      <View style={styles.headerRow}>
        <View style={styles.headerTitleBlock}>
          <Text style={styles.headerKicker}>{mission.subtitle}</Text>
          <Text style={styles.headerTitle}>{mission.title}</Text>
        </View>
        <View style={styles.headerBadges}>
          <View style={styles.xpBadge}>
            <Text style={styles.xpText}>✦ {toUrduDigits(state.xp)} XP</Text>
          </View>
          <View style={styles.levelBadge}>
            <Text style={styles.levelBadgeText}>سطح ۱</Text>
          </View>
        </View>
      </View>
    </View>
  );
}

function RoadmapConnector({
  fromX,
  toX,
  completed,
}: {
  fromX: number;
  toX: number;
  completed: boolean;
}) {
  const left = Math.min(fromX, toX);
  const width = Math.max(4, Math.abs(toX - fromX));
  const lineColor = completed ? colors.accent : colors.border;
  return (
    <View style={styles.connector}>
      <View
        style={[
          styles.connectorVertical,
          styles.connectorVerticalTop,
          { left: fromX - 2, backgroundColor: lineColor },
        ]}
      />
      <View
        style={[
          styles.connectorHorizontal,
          { left, width, backgroundColor: lineColor },
        ]}
      />
      <View
        style={[
          styles.connectorVertical,
          styles.connectorVerticalBottom,
          { left: toX - 2, backgroundColor: lineColor },
        ]}
      />
      <View
        style={[
          styles.connectorDot,
          { left: fromX - 5 },
          completed && styles.connectorDotDone,
        ]}
      />
    </View>
  );
}

const CIRCLE_SIZE = 82;
const NODE_ROW_HEIGHT = 144;
const LABEL_WIDTH = 190;

function TopicNode({
  station,
  status,
  left,
  onOpen,
}: {
  station: MissionStationDefinition;
  status: StationStatus;
  left: number;
  onOpen: () => void;
}) {
  const active = status === 'available';
  const completed = status === 'completed';
  const accent = colors.accent;
  const centerX = left + CIRCLE_SIZE / 2;

  return (
    <View style={styles.topicRow}>
      {active && (
        <View
          style={[
            styles.activeHalo,
            { left: left - 10, backgroundColor: colors.accentSoftStrong },
          ]}
        />
      )}
      <Pressable
        testID={`open-station-${station.id}`}
        accessibilityRole="button"
        accessibilityLabel={`${stationShortTitle(station)} ${station.title}`}
        accessibilityState={{ disabled: !active }}
        disabled={!active}
        onPress={onOpen}
        style={({ pressed }) => [
          styles.topicCircle,
          { left, backgroundColor: accent },
          completed && styles.topicCircleCompleted,
          !active && !completed && styles.topicCircleLocked,
          pressed && active && styles.topicCirclePressed,
        ]}
      >
        <Text
          style={[
            styles.topicCircleGlyph,
            completed && styles.topicCircleGlyphCompleted,
            !active && !completed && styles.topicCircleGlyphLocked,
          ]}
        >
          {completed ? '✓' : stationIcon(station)}
        </Text>
      </Pressable>

      <View
        style={[
          styles.topicLabelWrap,
          { left: centerX - LABEL_WIDTH / 2, width: LABEL_WIDTH },
        ]}
      >
        <Text
          style={[
            styles.topicLabel,
            !active && !completed && styles.topicLabelLocked,
          ]}
        >
          {stationShortTitle(station)}
        </Text>
        <Text
          style={[
            styles.topicState,
            active && styles.topicStateActive,
            completed && styles.topicStateCompleted,
          ]}
        >
          {completed
            ? `مکمل · +${toUrduDigits(station.xp)} XP`
            : active
            ? 'شروع کریں'
            : 'بند ہے'}
        </Text>
      </View>
    </View>
  );
}

function JourneyRoadmap({
  mission,
  state,
  dispatch,
}: {
  mission: MissionDefinition;
  state: MissionState;
  dispatch: React.Dispatch<MissionAction>;
}) {
  const { width } = useWindowDimensions();
  const roadmapWidth = Math.max(280, width - 32);
  const positions = mission.stations.map((_, index) =>
    index % 2 === 0 ? 24 : roadmapWidth - CIRCLE_SIZE - 24,
  );
  const completedCount = Object.values(state.stationStatuses).filter(
    value => value === 'completed',
  ).length;

  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      contentContainerStyle={styles.roadmapScroll}
    >
      <View style={styles.roadmapTopRow}>
        <View>
          <Text style={styles.roadmapKicker}>آپ کا سفر</Text>
          <Text style={styles.roadmapHint}>دائرے پر ٹیپ کریں</Text>
        </View>
        <View style={styles.roadmapProgressBadge}>
          <Text style={styles.roadmapProgressText}>
            {toUrduDigits(completedCount)} از{' '}
            {toUrduDigits(mission.stations.length)}
          </Text>
        </View>
      </View>

      <View style={[styles.roadmap, { width: roadmapWidth }]}>
        {mission.stations.map((station, index) => {
          const status = state.stationStatuses[station.id] ?? 'locked';
          const left = positions[index];
          const centerX = left + CIRCLE_SIZE / 2;
          const nextLeft = positions[index + 1];
          return (
            <React.Fragment key={station.id}>
              <TopicNode
                station={station}
                status={status}
                left={left}
                onOpen={() =>
                  dispatch({ type: 'OPEN_STATION', stationIndex: index })
                }
              />
              {nextLeft !== undefined && (
                <RoadmapConnector
                  fromX={centerX}
                  toX={nextLeft + CIRCLE_SIZE / 2}
                  completed={status === 'completed'}
                />
              )}
            </React.Fragment>
          );
        })}
      </View>
    </ScrollView>
  );
}

function LessonTopBar({
  title,
  stepLabel,
  progress,
  onExit,
}: {
  title: string;
  stepLabel: string;
  progress: number;
  onExit: () => void;
}) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.lessonTopBar, { paddingTop: insets.top + 8 }]}>
      <View style={styles.lessonTopRow}>
        <Pressable
          testID="exit-station-button"
          accessibilityRole="button"
          accessibilityLabel="نقشے پر واپس جائیں"
          onPress={onExit}
          style={({ pressed }) => [
            styles.exitButton,
            pressed && styles.exitButtonPressed,
          ]}
        >
          <Text style={styles.exitButtonText}>→</Text>
        </Pressable>
        <View style={styles.lessonTopTitleWrap}>
          <Text style={styles.lessonTopTitle}>{title}</Text>
        </View>
        <Text style={styles.lessonTopCounter}>{stepLabel}</Text>
      </View>
      <View style={styles.lessonTopProgressTrack}>
        <View
          style={[
            styles.lessonTopProgressFill,
            { width: `${Math.max(4, Math.min(100, progress))}%` },
          ]}
        />
      </View>
    </View>
  );
}

function LetterGridLesson({
  letters,
  caption,
}: {
  letters: LetterCard[];
  caption: string;
}) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const playPronunciation = usePronunciationPlayer();
  const selected = letters[selectedIndex];
  const rows = Array.from({ length: Math.ceil(letters.length / 7) }, (_, row) =>
    letters.slice(row * 7, row * 7 + 7),
  );

  return (
    <View>
      <Text style={styles.sectionCaption}>{caption}</Text>
      <View style={styles.letterGrid}>
        {rows.map((row, rowIndex) => (
          <View key={`letter-row-${rowIndex}`} style={styles.letterRow}>
            {row.map(letter => {
              const index = letters.findIndex(
                item => item.glyph === letter.glyph,
              );
              const selectedCell = index === selectedIndex;
              return (
                <Pressable
                  key={letter.glyph}
                  accessibilityRole="button"
                  accessibilityLabel={`حرف ${letter.name}`}
                  onPress={() => {
                    setSelectedIndex(index);
                    playPronunciation(letter.audioKey);
                  }}
                  style={({ pressed }) => [
                    styles.letterCell,
                    selectedCell && styles.letterCellSelected,
                    pressed && styles.pressedOpacity,
                  ]}
                >
                  <Text
                    style={[
                      styles.letterGlyph,
                      selectedCell && styles.letterGlyphSelected,
                    ]}
                  >
                    {letter.glyph}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        ))}
      </View>
      <View style={styles.letterInspector}>
        <View style={styles.letterInspectorGlyphWrap}>
          <Text style={styles.letterInspectorGlyph}>{selected.glyph}</Text>
        </View>
        <View style={styles.letterInspectorCopy}>
          <Text style={styles.inspectorLabel}>حرف کا نام</Text>
          <Text style={styles.letterInspectorName}>{selected.name}</Text>
        </View>
        <AudioButton audioKey={selected.audioKey} />
      </View>
    </View>
  );
}

function HarakatLesson({
  items,
  caption,
}: {
  items: HarakaCard[];
  caption: string;
}) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const playPronunciation = usePronunciationPlayer();
  const selected = items[selectedIndex];

  return (
    <View>
      <Text style={styles.sectionCaption}>{caption}</Text>
      <View style={styles.harakaRow}>
        {items.map((item, index) => {
          const selectedCell = index === selectedIndex;
          return (
            <Pressable
              key={item.form}
              accessibilityRole="button"
              accessibilityLabel={`${item.urduName} ${item.arabicName}`}
              onPress={() => {
                setSelectedIndex(index);
                playPronunciation(item.audioKey);
              }}
              style={({ pressed }) => [
                styles.harakaCard,
                selectedCell && styles.harakaCardSelected,
                pressed && styles.pressedOpacity,
              ]}
            >
              <Text style={styles.harakaForm}>{item.form}</Text>
              <Text style={styles.harakaUrduName}>{item.urduName}</Text>
              <Text style={styles.harakaArabicName}>{item.arabicName}</Text>
            </Pressable>
          );
        })}
      </View>
      <View style={styles.harakaInspector}>
        <View style={styles.harakaInspectorTop}>
          <View style={styles.harakaInspectorCopy}>
            <Text style={styles.inspectorLabel}>
              {selected.urduName} — {selected.arabicName}
            </Text>
            <Text style={styles.harakaInspectorAdjective}>
              {selected.adjective}
            </Text>
          </View>
          <AudioButton audioKey={selected.audioKey} />
        </View>
        <Text style={styles.harakaRule}>{selected.rule}</Text>
      </View>
    </View>
  );
}

function AnswerOption({
  option,
  selected,
  submitted,
  correct,
  onPress,
}: {
  option: GateQuestion['options'][number];
  selected: boolean;
  submitted: boolean;
  correct: boolean;
  onPress: () => void;
}) {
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
      <Text
        style={[
          styles.answerIndicator,
          showCorrect && styles.answerTextCorrect,
          showWrong && styles.answerTextWrong,
        ]}
      >
        {showCorrect ? '✓' : showWrong ? '×' : '○'}
      </Text>
    </Pressable>
  );
}

function PracticeCard({
  question,
  selectedOptionId,
  submitted,
  onSelect,
}: {
  question: GateQuestion;
  selectedOptionId: string | null;
  submitted: boolean;
  onSelect: (optionId: string) => void;
}) {
  const correct = selectedOptionId === question.correctOptionId;
  return (
    <View style={styles.practiceCard}>
      {question.audioKey && (
        <View style={styles.listenPrompt}>
          <Text style={styles.listenPromptText}>تلفظ سنیں</Text>
          <AudioButton audioKey={question.audioKey} />
        </View>
      )}
      {question.display && (
        <View style={styles.displayGlyphWrap}>
          <Text style={styles.displayGlyph}>{question.display}</Text>
        </View>
      )}
      <Text style={styles.questionPrompt}>{question.prompt}</Text>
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

type ConceptFlowStep =
  | { kind: 'intro' }
  | { kind: 'explore' }
  | { kind: 'practice'; question: GateQuestion };

function HorizontalStep({ children }: { children: React.ReactNode }) {
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const animation = Animated.timing(progress, {
      toValue: 1,
      duration: 240,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [progress]);

  return (
    <Animated.View
      style={{
        opacity: progress,
        transform: [
          {
            translateX: progress.interpolate({
              inputRange: [0, 1],
              outputRange: [-34, 0],
            }),
          },
        ],
      }}
    >
      {children}
    </Animated.View>
  );
}

function previewAudioKey(station: ConceptStationDefinition): AudioKey | null {
  if (station.display.type === 'letter_grid') {
    return station.display.letters[0]?.audioKey ?? null;
  }
  return station.display.items[0]?.audioKey ?? null;
}

function ConceptLesson({
  station,
  dispatch,
}: {
  station: ConceptStationDefinition;
  dispatch: React.Dispatch<MissionAction>;
}) {
  const insets = useSafeAreaInsets();
  const scrollRef = useRef<ScrollViewInstance>(null);
  const [stepIndex, setStepIndex] = useState(0);
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const playPronunciation = usePronunciationPlayer();

  const steps: ConceptFlowStep[] = [
    { kind: 'intro' },
    { kind: 'explore' },
    ...station.practice.map(question => ({
      kind: 'practice' as const,
      question,
    })),
  ];
  const step = steps[stepIndex];
  const isLastStep = stepIndex === steps.length - 1;
  const introAudio = previewAudioKey(station);

  const goNext = () => {
    if (isLastStep) {
      dispatch({ type: 'COMPLETE_CONCEPT' });
      return;
    }
    scrollRef.current?.scrollTo({ y: 0, animated: false });
    setStepIndex(index => index + 1);
    setSelectedOptionId(null);
    setSubmitted(false);
  };

  const stepMode =
    step.kind === 'intro'
      ? 'تعارف'
      : step.kind === 'explore'
      ? 'سیکھیں'
      : 'مشق';
  let buttonLabel = 'آگے بڑھیں';
  let buttonDisabled = false;
  let handlePrimary = goNext;

  if (step.kind === 'intro') {
    buttonLabel = 'آگے بڑھیں';
  } else if (step.kind === 'explore') {
    buttonLabel = 'مشق شروع کریں';
  } else if (!submitted) {
    buttonLabel = 'جواب دیں';
    buttonDisabled = !selectedOptionId;
    handlePrimary = () => setSubmitted(true);
  } else {
    const answerWasWrong = selectedOptionId !== step.question.correctOptionId;
    buttonLabel = answerWasWrong
      ? 'سمجھ گیا'
      : isLastStep
      ? 'موضوع مکمل کریں'
      : 'اگلا';
  }

  return (
    <View style={styles.lessonScreen}>
      <LessonTopBar
        title={stationShortTitle(station)}
        stepLabel={`${stepMode} · ${toUrduDigits(
          stepIndex + 1,
        )} از ${toUrduDigits(steps.length)}`}
        progress={((stepIndex + 1) / steps.length) * 100}
        onExit={() => dispatch({ type: 'EXIT_STATION' })}
      />

      <ScrollView
        ref={scrollRef}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.flowScroll,
          step.kind === 'intro' && styles.introFlowScroll,
          { paddingBottom: 120 + insets.bottom },
        ]}
      >
        <HorizontalStep key={`${station.id}-${stepIndex}`}>
          {step.kind === 'intro' && (
            <View style={styles.introStep}>
              <Pressable
                testID="intro-audio-button"
                accessibilityRole="button"
                accessibilityLabel="تلفظ سنیں"
                accessibilityState={{ disabled: !introAudio }}
                disabled={!introAudio}
                onPress={() => introAudio && playPronunciation(introAudio)}
                style={({ pressed }) => [
                  styles.introGlyphOuter,
                  pressed && styles.introGlyphPressed,
                ]}
              >
                <View style={styles.introGlyphCircle}>
                  <Text style={styles.introGlyph}>{stationIcon(station)}</Text>
                </View>
                {introAudio && (
                  <View style={styles.introAudioBadge}>
                    <Text style={styles.introAudioIcon}>♪</Text>
                    <Text style={styles.introAudioText}>تلفظ سنیں</Text>
                  </View>
                )}
              </Pressable>
              <Text style={styles.stepEyebrow}>{station.eyebrow}</Text>
              <Text style={styles.stepTitle}>{station.title}</Text>
              <Text style={styles.stepBody}>{station.body}</Text>
              {introAudio && (
                <Text style={styles.introTapHint}>
                  {station.display.type === 'letter_grid'
                    ? 'پہلے حرف کا تلفظ سننے کے لیے دائرے پر ٹیپ کریں۔'
                    : 'پہلی حرکت کا تلفظ سننے کے لیے دائرے پر ٹیپ کریں۔'}
                </Text>
              )}
            </View>
          )}

          {step.kind === 'explore' && (
            <View style={styles.exploreStep}>
              <Text style={styles.stepEyebrow}>ٹیپ کریں، سنیں اور سیکھیں</Text>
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

          {step.kind === 'practice' && (
            <PracticeCard
              question={step.question}
              selectedOptionId={selectedOptionId}
              submitted={submitted}
              onSelect={optionId => setSelectedOptionId(optionId)}
            />
          )}
        </HorizontalStep>
      </ScrollView>

      <View
        style={[
          styles.lessonFooter,
          { paddingBottom: Math.max(insets.bottom, 12) },
        ]}
      >
        <PrimaryButton
          testID="topic-next-button"
          label={buttonLabel}
          disabled={buttonDisabled}
          onPress={handlePrimary}
        />
      </View>
    </View>
  );
}

function RemediationView({
  state,
  dispatch,
}: {
  state: MissionState;
  dispatch: React.Dispatch<MissionAction>;
}) {
  const score = getGateScore(state);
  return (
    <View style={styles.remediationCard} testID="gate-remediation">
      <View style={styles.remediationIcon}>
        <Text style={styles.remediationIconText}>↻</Text>
      </View>
      <Text style={styles.remediationTitle}>بہت قریب آ گئے!</Text>
      <Text style={styles.remediationBody}>
        آپ کے {toUrduDigits(score.correct)} جواب درست تھے۔ اگلا دروازہ کھولنے کے
        لیے کم از کم چار درست جواب چاہیے۔
      </Text>
      <View style={styles.remediationReview}>
        <Text style={styles.remediationReviewTitle}>ان نکات کو دہرائیں</Text>
        <View style={styles.conceptChips}>
          {state.gate.missedConcepts.map(concept => (
            <View key={concept} style={styles.conceptChip}>
              <Text style={styles.conceptChipText}>{concept}</Text>
            </View>
          ))}
        </View>
        <Text style={styles.remediationTip}>
          زبر حرف کے اوپر، زیر نیچے اور پیش اوپر بنی ہوئی علامت ہے۔ دوبارہ کوشش
          میں نئے سوالات ملیں گے۔
        </Text>
      </View>
      <PrimaryButton
        testID="retry-gate-button"
        label="دوبارہ کوشش کریں"
        onPress={() => dispatch({ type: 'RETRY_GATE' })}
      />
    </View>
  );
}

function AssessmentLesson({
  mission,
  state,
  station,
  dispatch,
}: {
  mission: MissionDefinition;
  state: MissionState;
  station: AssessmentStationDefinition;
  dispatch: React.Dispatch<MissionAction>;
}) {
  const insets = useSafeAreaInsets();
  const question = getCurrentGateQuestion(mission, state);
  const remediation = state.gate.showRemediation || !question;
  const submitted = state.gate.feedback !== null;
  const isLastQuestion =
    state.gate.questionIndex >= station.questions.length - 1;

  if (remediation) {
    return (
      <View style={styles.lessonScreen}>
        <LessonTopBar
          title="عملی امتحان"
          stepLabel="دوبارہ کوشش"
          progress={100}
          onExit={() => dispatch({ type: 'EXIT_STATION' })}
        />
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            styles.assessmentFlowScroll,
            { paddingBottom: 36 + insets.bottom },
          ]}
        >
          <RemediationView state={state} dispatch={dispatch} />
        </ScrollView>
      </View>
    );
  }

  const questionProgress =
    ((state.gate.questionIndex + (submitted ? 1 : 0)) /
      station.questions.length) *
    100;

  return (
    <View style={styles.lessonScreen}>
      <LessonTopBar
        title="عملی امتحان"
        stepLabel={`سوال ${toUrduDigits(
          state.gate.questionIndex + 1,
        )} از ${toUrduDigits(station.questions.length)}`}
        progress={questionProgress}
        onExit={() => dispatch({ type: 'EXIT_STATION' })}
      />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.assessmentFlowScroll,
          { paddingBottom: 120 + insets.bottom },
        ]}
      >
        <PracticeCard
          question={question}
          selectedOptionId={state.gate.selectedOptionId}
          submitted={submitted}
          onSelect={optionId =>
            dispatch({ type: 'SELECT_GATE_OPTION', optionId })
          }
        />
      </ScrollView>
      <View
        style={[
          styles.lessonFooter,
          { paddingBottom: Math.max(insets.bottom, 12) },
        ]}
      >
        <PrimaryButton
          testID={submitted ? 'gate-next-button' : 'gate-submit-button'}
          disabled={!submitted && !state.gate.selectedOptionId}
          label={
            submitted
              ? isLastQuestion
                ? 'نتیجہ دیکھیں'
                : 'اگلا سوال'
              : 'جواب دیں'
          }
          onPress={() =>
            dispatch({
              type: submitted ? 'NEXT_GATE_STEP' : 'SUBMIT_GATE_ANSWER',
            })
          }
        />
      </View>
    </View>
  );
}

function ResultScreen({
  state,
  onReset,
}: {
  state: MissionState;
  onReset: () => void;
}) {
  const insets = useSafeAreaInsets();
  const score = getGateScore(state);
  return (
    <ScrollView
      style={styles.resultScreen}
      contentContainerStyle={{ paddingBottom: 28 + insets.bottom }}
      showsVerticalScrollIndicator={false}
    >
      <View style={[styles.resultHero, { paddingTop: insets.top + 34 }]}>
        <View style={styles.resultCircleOne} />
        <View style={styles.resultCircleTwo} />
        <View style={styles.confettiOne} />
        <View style={styles.confettiTwo} />
        <View style={styles.confettiThree} />
        <View style={styles.resultEmblem}>
          <Text style={styles.resultEmblemStar}>✦</Text>
          <View style={styles.resultEmblemCheck}>
            <Text style={styles.resultEmblemCheckText}>✓</Text>
          </View>
        </View>
        <View style={styles.resultEyebrow}>
          <Text style={styles.resultEyebrowText}>دروازہ کھل گیا</Text>
        </View>
        <Text style={styles.resultTitle}>پہلا مشن مکمل!</Text>
        <Text style={styles.resultSubtitle}>
          آپ نے ۲۸ حروفِ ہجاء اور زبر، زیر، پیش کو پہچان لیا۔ اگلے مشن کا راستہ
          کھل گیا ہے۔
        </Text>
      </View>

      <View style={styles.resultBody}>
        <View style={styles.resultStats}>
          <View style={styles.resultStat}>
            <Text style={styles.resultStatValue}>{toUrduDigits(state.xp)}</Text>
            <Text style={styles.resultStatLabel}>کل XP</Text>
          </View>
          <View style={styles.resultStatDivider} />
          <View style={styles.resultStat}>
            <Text style={styles.resultStatValue}>
              {toUrduDigits(score.percentage)}٪
            </Text>
            <Text style={styles.resultStatLabel}>امتحان</Text>
          </View>
          <View style={styles.resultStatDivider} />
          <View style={styles.resultStat}>
            <Text style={styles.resultStatValue}>
              {toUrduDigits(score.correct)}/{toUrduDigits(score.total)}
            </Text>
            <Text style={styles.resultStatLabel}>درست جواب</Text>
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

        <PrimaryButton
          testID="restart-mission-button"
          label="مشن دوبارہ چلائیں"
          onPress={onReset}
        />
      </View>
    </ScrollView>
  );
}

type CompletionNotice = {
  id: string;
  title: string;
  xp: number;
};

function CompletionToast({
  notice,
  onDismiss,
}: {
  notice: CompletionNotice;
  onDismiss: () => void;
}) {
  const insets = useSafeAreaInsets();
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    progress.setValue(0);
    Animated.spring(progress, {
      toValue: 1,
      damping: 16,
      stiffness: 180,
      mass: 0.8,
      useNativeDriver: true,
    }).start();
    const timer = setTimeout(onDismiss, 2200);
    return () => {
      clearTimeout(timer);
      progress.stopAnimation();
    };
  }, [notice.id, onDismiss, progress]);

  return (
    <Animated.View
      pointerEvents="none"
      testID="completion-toast"
      style={[
        styles.completionToast,
        {
          bottom: 24 + insets.bottom,
          opacity: progress,
          transform: [
            {
              translateY: progress.interpolate({
                inputRange: [0, 1],
                outputRange: [18, 0],
              }),
            },
          ],
        },
      ]}
    >
      <View style={styles.completionToastCheck}>
        <Text style={styles.completionToastCheckText}>✓</Text>
      </View>
      <View style={styles.completionToastCopy}>
        <Text style={styles.completionToastTitle}>
          شاباش! {notice.title} مکمل
        </Text>
        <Text style={styles.completionToastMeta}>اگلا پڑاؤ کھل گیا</Text>
      </View>
      <Text style={styles.completionToastXp}>
        +{toUrduDigits(notice.xp)} XP
      </Text>
    </Animated.View>
  );
}

export function MissionGame() {
  const mission = HURUF_AL_HIJJA_MISSION;
  const [completionNotice, setCompletionNotice] =
    useState<CompletionNotice | null>(null);
  const reducer = useCallback(
    (
      state: ReturnType<typeof createInitialMissionState>,
      action: Parameters<typeof missionReducer>[1],
    ) => missionReducer(state, action, mission),
    [mission],
  );
  const [state, dispatch] = useReducer(
    reducer,
    mission,
    createInitialMissionState,
  );
  const activeStation = mission.stations[state.activeStationIndex];
  const dismissCompletionNotice = useCallback(
    () => setCompletionNotice(null),
    [],
  );
  const sendAction = useCallback(
    (action: MissionAction) => {
      if (action.type === 'OPEN_STATION' || action.type === 'RESET') {
        setCompletionNotice(null);
      }
      if (
        action.type === 'COMPLETE_CONCEPT' &&
        activeStation?.kind === 'concept'
      ) {
        setCompletionNotice({
          id: `${activeStation.id}-${Date.now()}`,
          title: stationShortTitle(activeStation),
          xp: activeStation.xp,
        });
      }
      dispatch(action);
    },
    [activeStation, dispatch],
  );

  if (state.phase === 'result') {
    return (
      <View style={styles.root}>
        <ResultScreen
          state={state}
          onReset={() => {
            setCompletionNotice(null);
            dispatch({ type: 'RESET' });
          }}
        />
      </View>
    );
  }

  if (state.phase === 'concept' && activeStation?.kind === 'concept') {
    return (
      <View style={styles.root}>
        <ConceptLesson station={activeStation} dispatch={sendAction} />
      </View>
    );
  }

  if (state.phase === 'assessment' && activeStation?.kind === 'assessment') {
    return (
      <View style={styles.root}>
        <AssessmentLesson
          mission={mission}
          state={state}
          station={activeStation}
          dispatch={sendAction}
        />
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <MissionHeader mission={mission} state={state} />
      <JourneyRoadmap mission={mission} state={state} dispatch={sendAction} />
      {completionNotice && (
        <CompletionToast
          notice={completionNotice}
          onDismiss={dismissCompletionNotice}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    backgroundColor: colors.primary,
    paddingHorizontal: spacing[5],
    paddingBottom: spacing[5],
    overflow: 'hidden',
  },
  headerCircleOne: {
    position: 'absolute',
    width: 180,
    height: 180,
    borderRadius: radii.full,
    right: -85,
    top: -90,
    backgroundColor: colors.onPrimarySubtle,
  },
  headerCircleTwo: {
    position: 'absolute',
    width: 110,
    height: 110,
    borderRadius: radii.full,
    left: -48,
    bottom: -64,
    backgroundColor: colors.accentSoft,
  },
  headerRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing[3],
  },
  headerTitleBlock: {
    flex: 1,
    alignItems: 'flex-end',
  },
  headerKicker: {
    ...fontStyles.arabicLabel.semibold,
    color: colors.onPrimaryMuted,
    fontSize: fontSize[12],
    lineHeight: bodyLineHeight(fontSize[12]),
    writingDirection: 'rtl',
  },
  headerTitle: {
    ...fontStyles.arabic.bold,
    color: colors.onPrimary,
    fontSize: fontSize[28],
    lineHeight: arabicLineHeight(fontSize[28]),
    writingDirection: 'rtl',
    textAlign: 'right',
  },
  headerBadges: {
    alignItems: 'flex-start',
    gap: spacing[2],
  },
  xpBadge: {
    backgroundColor: colors.accentSoft,
    borderWidth: 1,
    borderColor: colors.accentBorder,
    borderRadius: radii.full,
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2],
  },
  xpText: {
    ...fontStyles.sans.bold,
    color: colors.accent,
    fontSize: fontSize[12],
    lineHeight: bodyLineHeight(fontSize[12]),
  },
  levelBadge: {
    backgroundColor: colors.onPrimarySubtle,
    borderRadius: radii.full,
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[1],
  },
  levelBadgeText: {
    ...fontStyles.arabicLabel.semibold,
    color: colors.onPrimary,
    fontSize: fontSize[12],
    lineHeight: bodyLineHeight(fontSize[12]),
    writingDirection: 'rtl',
  },
  roadmapScroll: {
    paddingHorizontal: spacing[4],
    paddingTop: spacing[4],
    paddingBottom: spacing[8],
  },
  roadmapTopRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing[4],
  },
  roadmapKicker: {
    ...fontStyles.arabic.bold,
    color: colors.primary,
    fontSize: fontSize[20],
    lineHeight: arabicLineHeight(fontSize[20]),
    textAlign: 'right',
    writingDirection: 'rtl',
  },
  roadmapHint: {
    ...fontStyles.arabicLabel.regular,
    color: colors.mutedForeground,
    fontSize: fontSize[12],
    lineHeight: bodyLineHeight(fontSize[12]),
    textAlign: 'right',
    writingDirection: 'rtl',
  },
  roadmapProgressBadge: {
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
    borderRadius: radii.full,
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2],
  },
  roadmapProgressText: {
    ...fontStyles.arabicLabel.bold,
    color: colors.primary,
    fontSize: fontSize[12],
    lineHeight: bodyLineHeight(fontSize[12]),
    writingDirection: 'rtl',
  },
  roadmap: {
    alignSelf: 'center',
    paddingBottom: spacing[3],
  },
  topicRow: {
    position: 'relative',
    height: NODE_ROW_HEIGHT,
  },
  activeHalo: {
    position: 'absolute',
    top: -10,
    width: CIRCLE_SIZE + 20,
    height: CIRCLE_SIZE + 20,
    borderRadius: radii.full,
  },
  topicCircle: {
    position: 'absolute',
    top: 0,
    width: CIRCLE_SIZE,
    height: CIRCLE_SIZE,
    borderRadius: radii.full,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 4,
    borderColor: colors.background,
    ...shadows.md,
  },
  topicCircleCompleted: {
    backgroundColor: colors.primary,
  },
  topicCircleLocked: {
    backgroundColor: colors.muted,
    shadowOpacity: 0,
    shadowRadius: 0,
    elevation: 0,
  },
  topicCirclePressed: {
    transform: [{ scale: 0.95 }],
  },
  topicCircleGlyph: {
    ...fontStyles.arabic.bold,
    color: colors.onAccent,
    fontSize: fontSize[36],
    lineHeight: arabicLineHeight(fontSize[36]),
  },
  topicCircleGlyphCompleted: {
    color: colors.onPrimary,
  },
  topicCircleGlyphLocked: {
    color: colors.mutedForeground,
    fontSize: fontSize[28],
  },
  topicLabelWrap: {
    position: 'absolute',
    top: CIRCLE_SIZE + spacing[2],
    alignItems: 'center',
  },
  topicLabel: {
    ...fontStyles.arabic.bold,
    color: colors.primary,
    fontSize: fontSize[18],
    lineHeight: arabicLineHeight(fontSize[18]),
    textAlign: 'center',
    writingDirection: 'rtl',
  },
  topicLabelLocked: {
    color: colors.mutedForeground,
  },
  topicState: {
    ...fontStyles.arabicLabel.semibold,
    color: colors.neutral500,
    fontSize: fontSize[12],
    lineHeight: bodyLineHeight(fontSize[12]),
    writingDirection: 'rtl',
  },
  topicStateActive: {
    color: colors.primary,
  },
  topicStateCompleted: {
    color: colors.primary,
  },
  connector: {
    position: 'relative',
    height: spacing[10],
  },
  connectorVertical: {
    position: 'absolute',
    width: 4,
    borderRadius: radii.full,
  },
  connectorVerticalTop: {
    top: 0,
    height: spacing[5],
  },
  connectorVerticalBottom: {
    top: spacing[4],
    height: spacing[6],
  },
  connectorHorizontal: {
    position: 'absolute',
    top: spacing[4],
    height: 4,
    borderRadius: radii.full,
  },
  connectorDot: {
    position: 'absolute',
    top: 13,
    width: 10,
    height: 10,
    borderRadius: radii.full,
    backgroundColor: colors.border,
    borderWidth: 2,
    borderColor: colors.background,
  },
  connectorDotDone: {
    backgroundColor: colors.accent,
  },
  lessonTopBar: {
    backgroundColor: colors.primary,
    paddingHorizontal: spacing[4],
    paddingBottom: spacing[3],
  },
  lessonTopRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    minHeight: 48,
    gap: spacing[2],
  },
  exitButton: {
    width: 40,
    height: 40,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.onPrimarySubtle,
  },
  exitButtonPressed: {
    backgroundColor: colors.onPrimaryBorder,
  },
  exitButtonText: {
    ...fontStyles.sans.bold,
    color: colors.onPrimary,
    fontSize: fontSize[24],
    lineHeight: bodyLineHeight(fontSize[24]),
  },
  lessonTopTitleWrap: {
    flex: 1,
    alignItems: 'flex-end',
  },
  lessonTopTitle: {
    ...fontStyles.arabic.bold,
    color: colors.onPrimary,
    fontSize: fontSize[20],
    lineHeight: arabicLineHeight(fontSize[20]),
    writingDirection: 'rtl',
  },
  lessonTopCounter: {
    ...fontStyles.arabicLabel.semibold,
    color: colors.onPrimaryMuted,
    fontSize: fontSize[12],
    lineHeight: bodyLineHeight(fontSize[12]),
    writingDirection: 'rtl',
  },
  lessonTopProgressTrack: {
    height: 6,
    borderRadius: radii.full,
    backgroundColor: colors.progressTrackOnPrimary,
    overflow: 'hidden',
    marginTop: spacing[2],
  },
  lessonTopProgressFill: {
    alignSelf: 'flex-end',
    height: '100%',
    borderRadius: radii.full,
    backgroundColor: colors.accent,
  },
  lessonScreen: {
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
  assessmentFlowScroll: {
    paddingHorizontal: spacing[4],
    paddingTop: spacing[5],
  },
  introStep: {
    alignItems: 'center',
  },
  introGlyphOuter: {
    width: 152,
    height: 152,
    borderRadius: radii.full,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.accentSoft,
    marginBottom: spacing[6],
  },
  introGlyphPressed: {
    transform: [{ scale: 0.97 }],
  },
  introGlyphCircle: {
    width: 108,
    height: 108,
    borderRadius: radii.full,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    borderWidth: 4,
    borderColor: colors.background,
    ...shadows.md,
  },
  introGlyph: {
    ...fontStyles.arabic.bold,
    color: colors.onPrimary,
    fontSize: fontSize[36],
    lineHeight: arabicLineHeight(fontSize[36]),
  },
  introAudioBadge: {
    position: 'absolute',
    bottom: -2,
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: spacing[1],
    borderRadius: radii.full,
    backgroundColor: colors.accent,
    borderWidth: 3,
    borderColor: colors.background,
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[1],
  },
  introAudioIcon: {
    ...fontStyles.sans.bold,
    color: colors.onAccent,
    fontSize: fontSize[14],
    lineHeight: bodyLineHeight(fontSize[14]),
  },
  introAudioText: {
    ...fontStyles.arabicLabel.bold,
    color: colors.onAccent,
    fontSize: fontSize[12],
    lineHeight: bodyLineHeight(fontSize[12]),
    writingDirection: 'rtl',
  },
  stepEyebrow: {
    ...fontStyles.arabicLabel.bold,
    color: colors.primary,
    fontSize: fontSize[12],
    lineHeight: bodyLineHeight(fontSize[12]),
    textAlign: 'center',
    writingDirection: 'rtl',
    marginBottom: spacing[2],
  },
  stepTitle: {
    ...fontStyles.arabic.bold,
    color: colors.primary,
    fontSize: fontSize[28],
    lineHeight: arabicLineHeight(fontSize[28]),
    textAlign: 'center',
    writingDirection: 'rtl',
  },
  stepBody: {
    ...fontStyles.arabic.regular,
    color: colors.neutral700,
    fontSize: fontSize[15],
    lineHeight: arabicLineHeight(fontSize[15]),
    textAlign: 'center',
    writingDirection: 'rtl',
    marginTop: spacing[2],
  },
  introTapHint: {
    ...fontStyles.arabicLabel.semibold,
    color: colors.primary,
    fontSize: fontSize[12],
    lineHeight: arabicLineHeight(fontSize[12]),
    textAlign: 'center',
    writingDirection: 'rtl',
    marginTop: spacing[3],
  },
  exploreStep: {
    gap: spacing[2],
  },
  whiteCard: {
    backgroundColor: colors.background,
    borderRadius: radii.xl,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing[4],
    ...shadows.sm,
  },
  sectionCaption: {
    ...fontStyles.arabic.regular,
    color: colors.mutedForeground,
    fontSize: fontSize[13],
    lineHeight: arabicLineHeight(fontSize[13]),
    textAlign: 'right',
    writingDirection: 'rtl',
    marginBottom: spacing[2],
  },
  letterGrid: {
    gap: spacing[1],
    backgroundColor: colors.neutralSurface,
    padding: spacing[2],
    borderRadius: radii.lg,
  },
  letterRow: {
    flexDirection: 'row-reverse',
    gap: spacing[1],
  },
  letterCell: {
    flex: 1,
    maxWidth: 50,
    aspectRatio: 0.82,
    borderRadius: radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
  },
  letterCellSelected: {
    backgroundColor: colors.accentSoft,
    borderColor: colors.accent,
    transform: [{ translateY: -1 }],
  },
  pressedOpacity: {
    opacity: 0.8,
  },
  letterGlyph: {
    ...fontStyles.arabic.bold,
    color: colors.primary,
    fontSize: fontSize[24],
    lineHeight: arabicLineHeight(fontSize[24]),
  },
  letterGlyphSelected: {
    color: colors.primary,
  },
  letterInspector: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: spacing[2],
    backgroundColor: colors.primary,
    borderRadius: radii.lg,
    padding: spacing[3],
    marginTop: spacing[2],
  },
  letterInspectorGlyphWrap: {
    width: 56,
    height: 56,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.onPrimarySubtle,
    borderWidth: 1,
    borderColor: colors.onPrimaryBorder,
  },
  letterInspectorGlyph: {
    ...fontStyles.arabic.bold,
    color: colors.onPrimary,
    fontSize: fontSize[28],
    lineHeight: arabicLineHeight(fontSize[28]),
  },
  letterInspectorCopy: {
    flex: 1,
    alignItems: 'flex-end',
  },
  inspectorLabel: {
    ...fontStyles.arabicLabel.semibold,
    color: colors.onPrimaryMuted,
    fontSize: fontSize[12],
    lineHeight: bodyLineHeight(fontSize[12]),
    writingDirection: 'rtl',
  },
  letterInspectorName: {
    ...fontStyles.arabic.bold,
    color: colors.onPrimary,
    fontSize: fontSize[24],
    lineHeight: arabicLineHeight(fontSize[24]),
  },
  audioButton: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: spacing[1],
    borderRadius: radii.full,
    backgroundColor: colors.accent,
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2],
  },
  audioButtonCompact: {
    paddingHorizontal: spacing[2],
    paddingVertical: spacing[1],
  },
  audioButtonPressed: {
    opacity: 0.86,
    transform: [{ scale: 0.98 }],
  },
  audioIcon: {
    ...fontStyles.sans.bold,
    color: colors.onAccent,
    fontSize: fontSize[16],
    lineHeight: bodyLineHeight(fontSize[16]),
  },
  audioButtonText: {
    ...fontStyles.arabicLabel.bold,
    color: colors.onAccent,
    fontSize: fontSize[12],
    lineHeight: bodyLineHeight(fontSize[12]),
    writingDirection: 'rtl',
  },
  harakaRow: {
    flexDirection: 'row-reverse',
    gap: spacing[2],
  },
  harakaCard: {
    flex: 1,
    alignItems: 'center',
    borderRadius: radii.lg,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.background,
    paddingVertical: spacing[3],
    paddingHorizontal: spacing[1],
  },
  harakaCardSelected: {
    borderColor: colors.accent,
    backgroundColor: colors.accentSoft,
    transform: [{ translateY: -3 }],
  },
  harakaForm: {
    ...fontStyles.arabic.bold,
    color: colors.primary,
    fontSize: fontSize[36],
    lineHeight: arabicLineHeight(fontSize[36]),
  },
  harakaUrduName: {
    ...fontStyles.arabic.bold,
    color: colors.primary,
    fontSize: fontSize[16],
    lineHeight: arabicLineHeight(fontSize[16]),
    writingDirection: 'rtl',
  },
  harakaArabicName: {
    ...fontStyles.arabic.regular,
    color: colors.mutedForeground,
    fontSize: fontSize[14],
    lineHeight: arabicLineHeight(fontSize[14]),
  },
  harakaInspector: {
    borderRadius: radii.lg,
    backgroundColor: colors.accentSoft,
    borderRightWidth: 4,
    borderRightColor: colors.accent,
    padding: spacing[3],
    marginTop: spacing[2],
  },
  harakaInspectorTop: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing[2],
  },
  harakaInspectorCopy: {
    flex: 1,
    alignItems: 'flex-end',
  },
  harakaInspectorAdjective: {
    ...fontStyles.arabic.bold,
    color: colors.primary,
    fontSize: fontSize[20],
    lineHeight: arabicLineHeight(fontSize[20]),
  },
  harakaRule: {
    ...fontStyles.arabic.regular,
    color: colors.primary,
    fontSize: fontSize[14],
    lineHeight: arabicLineHeight(fontSize[14]),
    textAlign: 'right',
    writingDirection: 'rtl',
    marginTop: spacing[2],
  },
  practiceCard: {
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
  questionPrompt: {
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
  lessonFooter: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.background,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    paddingHorizontal: spacing[4],
    paddingTop: spacing[3],
  },
  primaryButton: {
    minHeight: 54,
    borderRadius: radii.lg,
    backgroundColor: colors.accent,
    paddingHorizontal: spacing[5],
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing[2],
    ...shadows.sm,
  },
  primaryButtonPressed: {
    opacity: 0.88,
    transform: [{ scale: 0.988 }],
  },
  primaryButtonDisabled: {
    backgroundColor: colors.muted,
    shadowOpacity: 0,
    elevation: 0,
  },
  primaryButtonText: {
    ...fontStyles.arabic.semibold,
    color: colors.onAccent,
    fontSize: fontSize[16],
    lineHeight: arabicLineHeight(fontSize[16]),
    writingDirection: 'rtl',
  },
  primaryButtonArrow: {
    ...fontStyles.sans.bold,
    color: colors.onAccent,
    fontSize: fontSize[22],
    lineHeight: bodyLineHeight(fontSize[22]),
    marginTop: -2,
  },
  primaryButtonArrowDisabled: {
    color: colors.mutedForeground,
  },
  completionToast: {
    position: 'absolute',
    left: spacing[4],
    right: spacing[4],
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: spacing[3],
    backgroundColor: colors.primary,
    borderRadius: radii.xl,
    borderWidth: 1,
    borderColor: colors.onPrimaryBorder,
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[3],
    ...shadows.md,
  },
  completionToastCheck: {
    width: 36,
    height: 36,
    borderRadius: radii.full,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.accent,
  },
  completionToastCheckText: {
    ...fontStyles.sans.bold,
    color: colors.onAccent,
    fontSize: fontSize[20],
    lineHeight: bodyLineHeight(fontSize[20]),
  },
  completionToastCopy: {
    flex: 1,
    alignItems: 'flex-end',
  },
  completionToastTitle: {
    ...fontStyles.arabic.bold,
    color: colors.onPrimary,
    fontSize: fontSize[16],
    lineHeight: arabicLineHeight(fontSize[16]),
    writingDirection: 'rtl',
  },
  completionToastMeta: {
    ...fontStyles.arabicLabel.regular,
    color: colors.onPrimaryMuted,
    fontSize: fontSize[12],
    lineHeight: bodyLineHeight(fontSize[12]),
    writingDirection: 'rtl',
  },
  completionToastXp: {
    ...fontStyles.sans.bold,
    color: colors.accent,
    fontSize: fontSize[13],
    lineHeight: bodyLineHeight(fontSize[13]),
  },
  remediationCard: {
    backgroundColor: colors.background,
    borderRadius: radii.xl,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing[5],
  },
  remediationIcon: {
    width: 64,
    height: 64,
    borderRadius: radii.lg,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.accentSoft,
    alignSelf: 'center',
    marginBottom: spacing[3],
  },
  remediationIconText: {
    ...fontStyles.sans.bold,
    color: colors.primary,
    fontSize: fontSize[32],
    lineHeight: bodyLineHeight(fontSize[32]),
  },
  remediationTitle: {
    ...fontStyles.arabic.bold,
    color: colors.primary,
    fontSize: fontSize[26],
    lineHeight: arabicLineHeight(fontSize[26]),
    textAlign: 'center',
    writingDirection: 'rtl',
  },
  remediationBody: {
    ...fontStyles.arabic.regular,
    color: colors.neutral700,
    fontSize: fontSize[15],
    lineHeight: arabicLineHeight(fontSize[15]),
    textAlign: 'center',
    writingDirection: 'rtl',
    marginTop: spacing[1],
    marginBottom: spacing[4],
  },
  remediationReview: {
    backgroundColor: colors.neutralSurface,
    borderRadius: radii.lg,
    padding: spacing[4],
    marginBottom: spacing[4],
  },
  remediationReviewTitle: {
    ...fontStyles.arabic.bold,
    color: colors.primary,
    fontSize: fontSize[16],
    lineHeight: arabicLineHeight(fontSize[16]),
    textAlign: 'right',
    writingDirection: 'rtl',
  },
  remediationTip: {
    ...fontStyles.arabic.regular,
    color: colors.mutedForeground,
    fontSize: fontSize[13],
    lineHeight: arabicLineHeight(fontSize[13]),
    textAlign: 'right',
    writingDirection: 'rtl',
    marginTop: spacing[3],
  },
  conceptChips: {
    flexDirection: 'row-reverse',
    flexWrap: 'wrap',
    gap: spacing[2],
    marginTop: spacing[2],
  },
  conceptChip: {
    backgroundColor: colors.primary,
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
  resultScreen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  resultHero: {
    alignItems: 'center',
    backgroundColor: colors.primary,
    paddingHorizontal: spacing[6],
    paddingBottom: spacing[8],
    overflow: 'hidden',
  },
  resultCircleOne: {
    position: 'absolute',
    width: 220,
    height: 220,
    borderRadius: radii.full,
    top: -100,
    right: -90,
    backgroundColor: colors.onPrimarySubtle,
  },
  resultCircleTwo: {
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
  resultEmblem: {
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
  resultEmblemStar: {
    ...fontStyles.sans.bold,
    color: colors.accent,
    fontSize: fontSize[36],
    lineHeight: bodyLineHeight(fontSize[36]),
  },
  resultEmblemCheck: {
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
  resultEmblemCheckText: {
    ...fontStyles.sans.bold,
    color: colors.onAccent,
    fontSize: fontSize[18],
    lineHeight: bodyLineHeight(fontSize[18]),
  },
  resultEyebrow: {
    backgroundColor: colors.accentSoft,
    borderRadius: radii.full,
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[1],
    marginBottom: spacing[2],
  },
  resultEyebrowText: {
    ...fontStyles.arabicLabel.bold,
    color: colors.accent,
    fontSize: fontSize[12],
    lineHeight: bodyLineHeight(fontSize[12]),
    writingDirection: 'rtl',
  },
  resultTitle: {
    ...fontStyles.arabic.bold,
    color: colors.onPrimary,
    fontSize: fontSize[32],
    lineHeight: arabicLineHeight(fontSize[32]),
    textAlign: 'center',
    writingDirection: 'rtl',
  },
  resultSubtitle: {
    ...fontStyles.arabic.regular,
    color: colors.onPrimaryMuted,
    fontSize: fontSize[15],
    lineHeight: arabicLineHeight(fontSize[15]),
    textAlign: 'center',
    writingDirection: 'rtl',
    marginTop: spacing[2],
  },
  resultBody: {
    paddingHorizontal: spacing[4],
    marginTop: -spacing[4],
  },
  resultStats: {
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
  resultStat: {
    flex: 1,
    alignItems: 'center',
  },
  resultStatValue: {
    ...fontStyles.sans.bold,
    color: colors.primary,
    fontSize: fontSize[24],
    lineHeight: bodyLineHeight(fontSize[24]),
  },
  resultStatLabel: {
    ...fontStyles.arabicLabel.semibold,
    color: colors.neutral500,
    fontSize: fontSize[12],
    lineHeight: bodyLineHeight(fontSize[12]),
    writingDirection: 'rtl',
  },
  resultStatDivider: {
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
