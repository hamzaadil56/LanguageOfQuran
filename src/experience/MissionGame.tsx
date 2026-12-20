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

const colors = {
  ink: '#071A2B',
  inkSoft: '#0D2B3B',
  inkRaised: '#123B4D',
  teal: '#188C91',
  tealDeep: '#0E6670',
  mint: '#63E6BE',
  mintSoft: '#E1F8F0',
  gold: '#F4B942',
  goldSoft: '#FFF0C9',
  coral: '#FF7A7A',
  coralSoft: '#FFE5E1',
  paper: '#FFF9ED',
  paperWarm: '#F4E9D5',
  paperDeep: '#E7D7BA',
  text: '#102832',
  muted: '#637678',
  line: '#DDCAA8',
  white: '#FFFFFF',
  locked: '#A9B3AE',
  correct: '#178463',
  correctSoft: '#DFF6ED',
  wrong: '#B84D4D',
  wrongSoft: '#FCE5E1',
};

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

function stationAccent(
  station: MissionStationDefinition,
  index: number,
): string {
  if (station.kind === 'assessment') {
    return colors.coral;
  }
  return index === 0 ? colors.teal : colors.gold;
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
      <Text style={styles.primaryButtonArrow}>←</Text>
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
  const lineColor = completed ? colors.mint : '#D8C9AF';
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
  index,
  status,
  left,
  onOpen,
}: {
  station: MissionStationDefinition;
  index: number;
  status: StationStatus;
  left: number;
  onOpen: () => void;
}) {
  const active = status === 'available';
  const completed = status === 'completed';
  const accent = stationAccent(station, index);
  const centerX = left + CIRCLE_SIZE / 2;

  return (
    <View style={styles.topicRow}>
      {active && (
        <View
          style={[
            styles.activeHalo,
            { left: left - 10, backgroundColor: `${colors.gold}30` },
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
            completed && styles.topicCircleGlyphDark,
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
                index={index}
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
                { borderColor: item.accent },
                selectedCell && {
                  backgroundColor: `${item.accent}22`,
                  transform: [{ translateY: -3 }],
                },
                pressed && styles.pressedOpacity,
              ]}
            >
              <Text style={[styles.harakaForm, { color: item.accent }]}>
                {item.form}
              </Text>
              <Text style={styles.harakaUrduName}>{item.urduName}</Text>
              <Text style={styles.harakaArabicName}>{item.arabicName}</Text>
            </Pressable>
          );
        })}
      </View>
      <View
        style={[styles.harakaInspector, { borderRightColor: selected.accent }]}
      >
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
    backgroundColor: colors.paper,
  },
  header: {
    backgroundColor: colors.ink,
    paddingHorizontal: 18,
    paddingBottom: 18,
    overflow: 'hidden',
  },
  headerCircleOne: {
    position: 'absolute',
    width: 180,
    height: 180,
    borderRadius: 90,
    right: -85,
    top: -90,
    backgroundColor: 'rgba(24, 140, 145, 0.2)',
  },
  headerCircleTwo: {
    position: 'absolute',
    width: 110,
    height: 110,
    borderRadius: 55,
    left: -48,
    bottom: -64,
    backgroundColor: 'rgba(244, 185, 66, 0.1)',
  },
  headerRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  headerTitleBlock: {
    flex: 1,
    alignItems: 'flex-end',
  },
  headerKicker: {
    color: '#9EC0C5',
    fontSize: 11,
    lineHeight: 17,
    fontWeight: '800',
    writingDirection: 'rtl',
  },
  headerTitle: {
    color: colors.paper,
    fontSize: 27,
    lineHeight: 38,
    fontWeight: '900',
    writingDirection: 'rtl',
    textAlign: 'right',
  },
  headerBadges: {
    alignItems: 'flex-start',
    gap: 7,
  },
  xpBadge: {
    backgroundColor: 'rgba(244, 185, 66, 0.17)',
    borderWidth: 1,
    borderColor: 'rgba(244, 185, 66, 0.62)',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  xpText: {
    color: '#FFD77D',
    fontSize: 12,
    fontWeight: '900',
  },
  levelBadge: {
    backgroundColor: 'rgba(99, 230, 190, 0.14)',
    borderRadius: 999,
    paddingHorizontal: 11,
    paddingVertical: 5,
  },
  levelBadgeText: {
    color: colors.mint,
    fontSize: 10,
    fontWeight: '900',
    writingDirection: 'rtl',
  },
  roadmapScroll: {
    paddingHorizontal: 16,
    paddingTop: 18,
    paddingBottom: 34,
  },
  roadmapTopRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  roadmapKicker: {
    color: colors.text,
    fontSize: 19,
    lineHeight: 28,
    fontWeight: '900',
    textAlign: 'right',
    writingDirection: 'rtl',
  },
  roadmapHint: {
    color: colors.muted,
    fontSize: 11,
    lineHeight: 18,
    fontWeight: '600',
    textAlign: 'right',
    writingDirection: 'rtl',
  },
  roadmapProgressBadge: {
    backgroundColor: colors.paperWarm,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  roadmapProgressText: {
    color: colors.tealDeep,
    fontSize: 11,
    fontWeight: '900',
    writingDirection: 'rtl',
  },
  roadmap: {
    alignSelf: 'center',
    paddingBottom: 12,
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
    borderRadius: (CIRCLE_SIZE + 20) / 2,
  },
  topicCircle: {
    position: 'absolute',
    top: 0,
    width: CIRCLE_SIZE,
    height: CIRCLE_SIZE,
    borderRadius: CIRCLE_SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 5,
    borderColor: colors.paper,
    shadowColor: '#000000',
    shadowOpacity: 0.16,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 5 },
    elevation: 6,
  },
  topicCircleCompleted: {
    backgroundColor: colors.mint,
  },
  topicCircleLocked: {
    backgroundColor: colors.paperDeep,
    shadowOpacity: 0,
    elevation: 0,
  },
  topicCirclePressed: {
    transform: [{ scale: 0.95 }],
  },
  topicCircleGlyph: {
    color: colors.paper,
    fontSize: 36,
    lineHeight: 48,
    fontWeight: '900',
  },
  topicCircleGlyphDark: {
    color: colors.ink,
  },
  topicCircleGlyphLocked: {
    color: '#8F9A95',
    fontSize: 27,
  },
  topicLabelWrap: {
    position: 'absolute',
    top: CIRCLE_SIZE + 8,
    alignItems: 'center',
  },
  topicLabel: {
    color: colors.text,
    fontSize: 18,
    lineHeight: 27,
    fontWeight: '900',
    textAlign: 'center',
    writingDirection: 'rtl',
  },
  topicLabelLocked: {
    color: '#8E9995',
  },
  topicState: {
    color: '#9AA5A1',
    fontSize: 10,
    lineHeight: 16,
    fontWeight: '800',
    writingDirection: 'rtl',
  },
  topicStateActive: {
    color: colors.tealDeep,
  },
  topicStateCompleted: {
    color: colors.correct,
  },
  connector: {
    position: 'relative',
    height: 40,
  },
  connectorVertical: {
    position: 'absolute',
    width: 4,
    borderRadius: 2,
  },
  connectorVerticalTop: {
    top: 0,
    height: 18,
  },
  connectorVerticalBottom: {
    top: 16,
    height: 24,
  },
  connectorHorizontal: {
    position: 'absolute',
    top: 16,
    height: 4,
    borderRadius: 2,
  },
  connectorDot: {
    position: 'absolute',
    top: 13,
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#D8C9AF',
    borderWidth: 2,
    borderColor: colors.paper,
  },
  connectorDotDone: {
    backgroundColor: colors.mint,
  },
  lessonTopBar: {
    backgroundColor: colors.ink,
    paddingHorizontal: 14,
    paddingBottom: 12,
  },
  lessonTopRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    minHeight: 48,
    gap: 10,
  },
  exitButton: {
    width: 40,
    height: 40,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.09)',
  },
  exitButtonPressed: {
    backgroundColor: 'rgba(255,255,255,0.16)',
  },
  exitButtonText: {
    color: colors.paper,
    fontSize: 24,
    lineHeight: 30,
    fontWeight: '900',
  },
  lessonTopTitleWrap: {
    flex: 1,
    alignItems: 'flex-end',
  },
  lessonTopTitle: {
    color: colors.paper,
    fontSize: 20,
    lineHeight: 29,
    fontWeight: '900',
    writingDirection: 'rtl',
  },
  lessonTopCounter: {
    color: '#A9C4C8',
    fontSize: 11,
    fontWeight: '800',
    writingDirection: 'rtl',
  },
  lessonTopProgressTrack: {
    height: 6,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.13)',
    overflow: 'hidden',
    marginTop: 6,
  },
  lessonTopProgressFill: {
    alignSelf: 'flex-end',
    height: '100%',
    borderRadius: 999,
    backgroundColor: colors.mint,
  },
  lessonScreen: {
    flex: 1,
    backgroundColor: colors.paper,
  },
  flowScroll: {
    paddingHorizontal: 18,
    paddingTop: 22,
  },
  introFlowScroll: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingTop: 10,
  },
  assessmentFlowScroll: {
    paddingHorizontal: 18,
    paddingTop: 22,
  },
  introStep: {
    alignItems: 'center',
  },
  introGlyphOuter: {
    width: 152,
    height: 152,
    borderRadius: 76,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.goldSoft,
    marginBottom: 24,
  },
  introGlyphPressed: {
    transform: [{ scale: 0.97 }],
  },
  introGlyphCircle: {
    width: 108,
    height: 108,
    borderRadius: 54,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.teal,
    borderWidth: 5,
    borderColor: colors.paper,
    shadowColor: '#000000',
    shadowOpacity: 0.14,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 5,
  },
  introGlyph: {
    color: colors.paper,
    fontSize: 56,
    lineHeight: 72,
    fontWeight: '900',
  },
  introAudioBadge: {
    position: 'absolute',
    bottom: -2,
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 5,
    borderRadius: 999,
    backgroundColor: colors.ink,
    borderWidth: 3,
    borderColor: colors.paper,
    paddingHorizontal: 11,
    paddingVertical: 5,
  },
  introAudioIcon: {
    color: colors.mint,
    fontSize: 14,
    fontWeight: '900',
  },
  introAudioText: {
    color: colors.paper,
    fontSize: 10,
    fontWeight: '900',
    writingDirection: 'rtl',
  },
  stepEyebrow: {
    color: colors.tealDeep,
    fontSize: 11,
    lineHeight: 18,
    fontWeight: '900',
    textAlign: 'center',
    writingDirection: 'rtl',
    marginBottom: 6,
  },
  stepTitle: {
    color: colors.text,
    fontSize: 28,
    lineHeight: 42,
    fontWeight: '900',
    textAlign: 'center',
    writingDirection: 'rtl',
  },
  stepBody: {
    color: colors.muted,
    fontSize: 15,
    lineHeight: 28,
    fontWeight: '500',
    textAlign: 'center',
    writingDirection: 'rtl',
    marginTop: 10,
  },
  introTapHint: {
    color: colors.tealDeep,
    fontSize: 12,
    lineHeight: 20,
    fontWeight: '700',
    textAlign: 'center',
    writingDirection: 'rtl',
    marginTop: 14,
  },
  exploreStep: {
    gap: 10,
  },
  whiteCard: {
    backgroundColor: colors.white,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 14,
    shadowColor: '#000000',
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 5 },
    elevation: 3,
  },
  sectionCaption: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 20,
    fontWeight: '600',
    textAlign: 'right',
    writingDirection: 'rtl',
    marginBottom: 10,
  },
  letterGrid: {
    gap: 6,
    backgroundColor: colors.paperWarm,
    padding: 9,
    borderRadius: 19,
  },
  letterRow: {
    flexDirection: 'row-reverse',
    gap: 5,
  },
  letterCell: {
    flex: 1,
    maxWidth: 50,
    aspectRatio: 0.82,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: '#D8C5A3',
  },
  letterCellSelected: {
    backgroundColor: colors.ink,
    borderColor: colors.mint,
    transform: [{ translateY: -1 }],
  },
  pressedOpacity: {
    opacity: 0.8,
  },
  letterGlyph: {
    color: colors.text,
    fontSize: 25,
    lineHeight: 35,
    fontWeight: '700',
  },
  letterGlyphSelected: {
    color: colors.paper,
  },
  letterInspector: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.ink,
    borderRadius: 18,
    padding: 11,
    marginTop: 10,
  },
  letterInspectorGlyphWrap: {
    width: 57,
    height: 57,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.inkRaised,
    borderWidth: 1,
    borderColor: 'rgba(99, 230, 190, 0.45)',
  },
  letterInspectorGlyph: {
    color: '#FFF1C8',
    fontSize: 36,
    lineHeight: 48,
    fontWeight: '700',
  },
  letterInspectorCopy: {
    flex: 1,
    alignItems: 'flex-end',
  },
  inspectorLabel: {
    color: colors.muted,
    fontSize: 10,
    fontWeight: '800',
    writingDirection: 'rtl',
  },
  letterInspectorName: {
    color: colors.paper,
    fontSize: 24,
    lineHeight: 35,
    fontWeight: '900',
  },
  audioButton: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 5,
    borderRadius: 13,
    backgroundColor: colors.mint,
    paddingHorizontal: 10,
    paddingVertical: 9,
  },
  audioButtonCompact: {
    paddingHorizontal: 9,
    paddingVertical: 7,
  },
  audioButtonPressed: {
    backgroundColor: '#A2F5DC',
    transform: [{ scale: 0.98 }],
  },
  audioIcon: {
    color: colors.ink,
    fontSize: 16,
    fontWeight: '900',
  },
  audioButtonText: {
    color: colors.ink,
    fontSize: 10,
    fontWeight: '900',
    writingDirection: 'rtl',
  },
  harakaRow: {
    flexDirection: 'row-reverse',
    gap: 8,
  },
  harakaCard: {
    flex: 1,
    alignItems: 'center',
    borderRadius: 18,
    borderWidth: 2,
    backgroundColor: colors.white,
    paddingVertical: 10,
    paddingHorizontal: 4,
  },
  harakaForm: {
    fontSize: 38,
    lineHeight: 50,
    fontWeight: '700',
  },
  harakaUrduName: {
    color: colors.text,
    fontSize: 15,
    lineHeight: 23,
    fontWeight: '900',
    writingDirection: 'rtl',
  },
  harakaArabicName: {
    color: colors.muted,
    fontSize: 14,
    lineHeight: 23,
    fontWeight: '700',
  },
  harakaInspector: {
    borderRadius: 18,
    backgroundColor: colors.paperWarm,
    borderRightWidth: 5,
    padding: 12,
    marginTop: 10,
  },
  harakaInspectorTop: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  harakaInspectorCopy: {
    flex: 1,
    alignItems: 'flex-end',
  },
  harakaInspectorAdjective: {
    color: colors.tealDeep,
    fontSize: 20,
    lineHeight: 30,
    fontWeight: '900',
  },
  harakaRule: {
    color: colors.text,
    fontSize: 14,
    lineHeight: 25,
    fontWeight: '600',
    textAlign: 'right',
    writingDirection: 'rtl',
    marginTop: 9,
  },
  practiceCard: {
    backgroundColor: colors.white,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 16,
    shadowColor: '#000000',
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 5 },
    elevation: 3,
  },
  listenPrompt: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.paperWarm,
    borderRadius: 16,
    padding: 11,
    marginBottom: 13,
  },
  listenPromptText: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '900',
    writingDirection: 'rtl',
  },
  displayGlyphWrap: {
    width: 104,
    height: 104,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.goldSoft,
    borderWidth: 2,
    borderColor: '#E9CE88',
    alignSelf: 'center',
    marginBottom: 14,
  },
  displayGlyph: {
    color: colors.ink,
    fontSize: 52,
    lineHeight: 66,
    fontWeight: '900',
  },
  questionPrompt: {
    color: colors.text,
    fontSize: 23,
    lineHeight: 36,
    fontWeight: '900',
    textAlign: 'right',
    writingDirection: 'rtl',
    marginBottom: 13,
  },
  answerList: {
    gap: 9,
  },
  answerOption: {
    minHeight: 60,
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 15,
    paddingVertical: 9,
    borderRadius: 17,
    borderWidth: 1.5,
    borderColor: colors.line,
    backgroundColor: '#FFFCF5',
  },
  answerOptionGlyph: {
    minHeight: 68,
  },
  answerOptionSelected: {
    borderColor: colors.teal,
    backgroundColor: '#E9F8F3',
  },
  answerOptionCorrect: {
    borderColor: colors.correct,
    backgroundColor: colors.correctSoft,
  },
  answerOptionWrong: {
    borderColor: colors.wrong,
    backgroundColor: colors.wrongSoft,
  },
  answerOptionPressed: {
    backgroundColor: '#F1E9DA',
  },
  answerGlyph: {
    flex: 1,
    color: colors.text,
    fontSize: 34,
    lineHeight: 46,
    fontWeight: '700',
    textAlign: 'right',
  },
  answerText: {
    flex: 1,
    color: colors.text,
    fontSize: 20,
    lineHeight: 31,
    fontWeight: '800',
    textAlign: 'right',
    writingDirection: 'rtl',
  },
  answerIndicator: {
    width: 29,
    textAlign: 'right',
    color: '#9EADA9',
    fontSize: 22,
    fontWeight: '900',
  },
  answerTextCorrect: {
    color: colors.correct,
  },
  answerTextWrong: {
    color: colors.wrong,
  },
  feedbackBox: {
    marginTop: 12,
    borderRadius: 17,
    padding: 13,
    borderWidth: 1,
  },
  feedbackBoxCorrect: {
    backgroundColor: colors.correctSoft,
    borderColor: '#B9E9D7',
  },
  feedbackBoxWrong: {
    backgroundColor: colors.wrongSoft,
    borderColor: '#F0C1BA',
  },
  feedbackTitle: {
    fontSize: 16,
    lineHeight: 24,
    fontWeight: '900',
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
    color: colors.text,
    fontSize: 13,
    lineHeight: 23,
    fontWeight: '600',
    textAlign: 'right',
    writingDirection: 'rtl',
    marginTop: 4,
  },
  lessonFooter: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(255, 249, 237, 0.97)',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.line,
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  primaryButton: {
    minHeight: 54,
    borderRadius: 18,
    backgroundColor: colors.ink,
    paddingHorizontal: 18,
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  primaryButtonPressed: {
    backgroundColor: colors.tealDeep,
    transform: [{ scale: 0.988 }],
  },
  primaryButtonDisabled: {
    backgroundColor: '#9BA9A7',
  },
  primaryButtonText: {
    color: colors.paper,
    fontSize: 16,
    lineHeight: 24,
    fontWeight: '900',
    writingDirection: 'rtl',
  },
  primaryButtonArrow: {
    color: colors.mint,
    fontSize: 22,
    fontWeight: '900',
    marginTop: -2,
  },
  completionToast: {
    position: 'absolute',
    left: 16,
    right: 16,
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.ink,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(99, 230, 190, 0.45)',
    paddingHorizontal: 14,
    paddingVertical: 11,
    shadowColor: '#000000',
    shadowOpacity: 0.2,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 7 },
    elevation: 8,
  },
  completionToastCheck: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.mint,
  },
  completionToastCheckText: {
    color: colors.ink,
    fontSize: 20,
    fontWeight: '900',
  },
  completionToastCopy: {
    flex: 1,
    alignItems: 'flex-end',
  },
  completionToastTitle: {
    color: colors.paper,
    fontSize: 13,
    lineHeight: 20,
    fontWeight: '900',
    writingDirection: 'rtl',
  },
  completionToastMeta: {
    color: '#A9C4C8',
    fontSize: 10,
    lineHeight: 15,
    fontWeight: '700',
    writingDirection: 'rtl',
  },
  completionToastXp: {
    color: '#FFD77D',
    fontSize: 12,
    fontWeight: '900',
  },
  remediationCard: {
    backgroundColor: colors.white,
    borderRadius: 25,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 18,
  },
  remediationIcon: {
    width: 62,
    height: 62,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.goldSoft,
    alignSelf: 'center',
    marginBottom: 10,
  },
  remediationIconText: {
    color: colors.ink,
    fontSize: 32,
    fontWeight: '900',
  },
  remediationTitle: {
    color: colors.text,
    fontSize: 25,
    lineHeight: 36,
    fontWeight: '900',
    textAlign: 'center',
    writingDirection: 'rtl',
  },
  remediationBody: {
    color: colors.muted,
    fontSize: 14,
    lineHeight: 25,
    fontWeight: '500',
    textAlign: 'center',
    writingDirection: 'rtl',
    marginTop: 5,
    marginBottom: 14,
  },
  remediationReview: {
    backgroundColor: colors.paperWarm,
    borderRadius: 18,
    padding: 13,
    marginBottom: 14,
  },
  remediationReviewTitle: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '900',
    textAlign: 'right',
    writingDirection: 'rtl',
  },
  remediationTip: {
    color: colors.muted,
    fontSize: 13,
    lineHeight: 24,
    fontWeight: '600',
    textAlign: 'right',
    writingDirection: 'rtl',
    marginTop: 10,
  },
  conceptChips: {
    flexDirection: 'row-reverse',
    flexWrap: 'wrap',
    gap: 7,
    marginTop: 9,
  },
  conceptChip: {
    backgroundColor: colors.ink,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  conceptChipText: {
    color: colors.paper,
    fontSize: 11,
    lineHeight: 17,
    fontWeight: '800',
    writingDirection: 'rtl',
  },
  resultScreen: {
    flex: 1,
    backgroundColor: colors.paper,
  },
  resultHero: {
    alignItems: 'center',
    backgroundColor: colors.ink,
    paddingHorizontal: 22,
    paddingBottom: 34,
    overflow: 'hidden',
  },
  resultCircleOne: {
    position: 'absolute',
    width: 220,
    height: 220,
    borderRadius: 110,
    top: -100,
    right: -90,
    backgroundColor: 'rgba(24, 140, 145, 0.22)',
  },
  resultCircleTwo: {
    position: 'absolute',
    width: 150,
    height: 150,
    borderRadius: 75,
    left: -70,
    bottom: -60,
    backgroundColor: 'rgba(244, 185, 66, 0.11)',
  },
  confettiOne: {
    position: 'absolute',
    width: 9,
    height: 20,
    borderRadius: 3,
    backgroundColor: colors.mint,
    left: '18%',
    top: 88,
    transform: [{ rotate: '25deg' }],
  },
  confettiTwo: {
    position: 'absolute',
    width: 10,
    height: 18,
    borderRadius: 3,
    backgroundColor: colors.gold,
    right: '18%',
    top: 104,
    transform: [{ rotate: '-30deg' }],
  },
  confettiThree: {
    position: 'absolute',
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.coral,
    right: '26%',
    top: 48,
  },
  resultEmblem: {
    width: 84,
    height: 84,
    borderRadius: 42,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.inkRaised,
    borderWidth: 2,
    borderColor: 'rgba(244, 185, 66, 0.55)',
    marginBottom: 12,
  },
  resultEmblemStar: {
    color: colors.gold,
    fontSize: 43,
    lineHeight: 52,
  },
  resultEmblemCheck: {
    position: 'absolute',
    right: 5,
    bottom: 2,
    width: 29,
    height: 29,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.mint,
  },
  resultEmblemCheckText: {
    color: colors.ink,
    fontSize: 18,
    fontWeight: '900',
  },
  resultEyebrow: {
    backgroundColor: 'rgba(99, 230, 190, 0.15)',
    borderRadius: 999,
    paddingHorizontal: 11,
    paddingVertical: 5,
    marginBottom: 8,
  },
  resultEyebrowText: {
    color: colors.mint,
    fontSize: 11,
    fontWeight: '900',
    writingDirection: 'rtl',
  },
  resultTitle: {
    color: colors.paper,
    fontSize: 29,
    lineHeight: 42,
    fontWeight: '900',
    textAlign: 'center',
    writingDirection: 'rtl',
  },
  resultSubtitle: {
    color: '#B7D0D3',
    fontSize: 14,
    lineHeight: 26,
    fontWeight: '500',
    textAlign: 'center',
    writingDirection: 'rtl',
    marginTop: 7,
  },
  resultBody: {
    paddingHorizontal: 16,
    marginTop: -18,
  },
  resultStats: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'space-around',
    borderRadius: 21,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.line,
    paddingVertical: 16,
    paddingHorizontal: 8,
    shadowColor: '#000000',
    shadowOpacity: 0.08,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
    marginBottom: 12,
  },
  resultStat: {
    flex: 1,
    alignItems: 'center',
  },
  resultStatValue: {
    color: colors.ink,
    fontSize: 22,
    lineHeight: 30,
    fontWeight: '900',
  },
  resultStatLabel: {
    color: colors.muted,
    fontSize: 10,
    fontWeight: '700',
    writingDirection: 'rtl',
  },
  resultStatDivider: {
    width: StyleSheet.hairlineWidth,
    height: 34,
    backgroundColor: colors.line,
  },
  masteryCard: {
    backgroundColor: colors.white,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 14,
    marginBottom: 12,
  },
  masteryTitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '900',
    textAlign: 'right',
    writingDirection: 'rtl',
  },
  masteryChip: {
    backgroundColor: colors.paperWarm,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  masteryChipText: {
    color: colors.text,
    fontSize: 11,
    lineHeight: 17,
    fontWeight: '800',
    writingDirection: 'rtl',
  },
  unlockCard: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: 11,
    backgroundColor: colors.goldSoft,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#EFD28A',
    padding: 13,
    marginBottom: 13,
  },
  unlockIcon: {
    width: 42,
    height: 42,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.gold,
  },
  unlockIconText: {
    color: colors.ink,
    fontSize: 22,
  },
  unlockCopy: {
    flex: 1,
    alignItems: 'flex-end',
  },
  unlockLabel: {
    color: colors.muted,
    fontSize: 10,
    fontWeight: '700',
    writingDirection: 'rtl',
  },
  unlockTitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '900',
    writingDirection: 'rtl',
  },
});
