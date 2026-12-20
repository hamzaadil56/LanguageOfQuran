import React, { useEffect, useReducer, useRef } from 'react';
import {
  Animated,
  Easing,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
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
  DAILY_MINUTE_OPTIONS,
  EFFORT_TIERS,
  JOURNEY_STAGES,
  ONBOARDING_QUESTIONS,
  createInitialOnboardingState,
  getEffortTier,
  getCurrentQuestion,
  isCurrentQuestionAnswered,
  isLanguageSelected,
  onboardingProgress,
  onboardingReducer,
  type OnboardingAction,
  type OnboardingProfile,
  type OnboardingState,
} from './onboarding';

const urduDigits = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];

const DUA_WORDS = ['رَبِّ', 'يَسِّرْ', 'وَلَا', 'تُعَسِّرْ'];
const DUA_TRANSLATION = 'اے میرے رب! میرے لیے آسان فرما اور مشکل نہ بنا';

function toUrduDigits(value: number | string): string {
  return String(value).replace(/\d/g, digit => urduDigits[Number(digit)]);
}

function LogoMark({ size = 76 }: { size?: number }) {
  return (
    <View
      style={[
        styles.logoMark,
        { width: size, height: size, borderRadius: size * 0.3 },
      ]}
    >
      <Text style={[styles.logoGlyph, { fontSize: size * 0.52 }]}>ق</Text>
    </View>
  );
}

function UstadAvatar() {
  return (
    <View style={styles.ustadAvatarHalo}>
      <View style={styles.ustadAvatar}>
        <View style={styles.ustadAvatarInner}>
          <Text style={styles.ustadAvatarGlyph}>ع</Text>
        </View>
      </View>
      <View style={styles.ustadAvatarBadge}>
        <Text style={styles.ustadAvatarBadgeText}>استاد</Text>
      </View>
    </View>
  );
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

function ScreenFooter({ children }: { children: React.ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <View
      style={[
        styles.screenFooter,
        { paddingBottom: Math.max(insets.bottom, 12) },
      ]}
    >
      {children}
    </View>
  );
}

function OnboardingHeader({
  title,
  progress,
  stepLabel,
  onBack,
}: {
  title: string;
  progress: number;
  stepLabel: string;
  onBack?: () => void;
}) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
      <View style={styles.headerRow}>
        {onBack ? (
          <Pressable
            testID="onboarding-back-button"
            accessibilityRole="button"
            accessibilityLabel="واپس جائیں"
            onPress={onBack}
            style={({ pressed }) => [
              styles.headerBack,
              pressed && styles.headerBackPressed,
            ]}
          >
            <Text style={styles.headerBackText}>→</Text>
          </Pressable>
        ) : (
          <View style={styles.headerBackPlaceholder} />
        )}
        <View style={styles.headerTitleWrap}>
          <Text style={styles.headerTitle}>{title}</Text>
        </View>
        <Text style={styles.headerCounter}>{stepLabel}</Text>
      </View>
      <View style={styles.headerProgressTrack}>
        <View
          style={[
            styles.headerProgressFill,
            { width: `${Math.max(4, Math.min(100, progress * 100))}%` },
          ]}
        />
      </View>
    </View>
  );
}

function ChoiceRow({
  option,
  selected,
  onPress,
  testID,
}: {
  option: { value: string; label: string };
  selected: boolean;
  onPress: () => void;
  testID: string;
}) {
  return (
    <Pressable
      testID={testID}
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.choiceRow,
        selected && styles.choiceRowSelected,
        pressed && styles.choiceRowPressed,
      ]}
    >
      <Text style={[styles.choiceLabel, selected && styles.choiceLabelSelected]}>
        {option.label}
      </Text>
      <View
        style={[
          styles.choiceIndicator,
          selected && styles.choiceIndicatorSelected,
        ]}
      >
        {selected && <View style={styles.choiceIndicatorDot} />}
      </View>
    </Pressable>
  );
}

function SplashScreen() {
  const intro = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const animation = Animated.parallel([
      Animated.timing(intro, {
        toValue: 1,
        duration: 700,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]);
    animation.start();
    return () => animation.stop();
  }, [intro]);

  return (
    <View style={styles.splashScreen} testID="splash-screen">
      <View style={styles.splashCircleOne} />
      <View style={styles.splashCircleTwo} />
      <Animated.View
        style={[
          styles.splashContent,
          {
            opacity: intro,
            transform: [
              {
                scale: intro.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0.9, 1],
                }),
              },
            ],
          },
        ]}
      >
        <LogoMark />
        <Text style={styles.splashTitle}>زبانِ قرآن</Text>
        <Text style={styles.splashSubtitle}>Language of Quran</Text>
      </Animated.View>
      <View style={styles.splashFooter}>
        <Text style={styles.splashFooterText}>قرآن کی زبان سیکھیں</Text>
      </View>
    </View>
  );
}

function LanguageScreen({
  state,
  dispatch,
}: {
  state: OnboardingState;
  dispatch: React.Dispatch<OnboardingAction>;
}) {
  const progress = onboardingProgress(state);
  return (
    <View style={styles.screen}>
      <OnboardingHeader
        title="اپنی زبان منتخب کریں"
        stepLabel={`قدم ${toUrduDigits(progress.index + 1)} از ${toUrduDigits(
          progress.total,
        )}`}
        progress={progress.index / (progress.total - 1)}
      />
      <ScrollView
        contentContainerStyle={styles.screenScroll}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.screenSubtitle}>
          آپ کس زبان میں سیکھنا پسند کریں گے؟
        </Text>

        <View style={styles.languageList}>
          <Pressable
            testID="language-option-urdu"
            accessibilityRole="radio"
            accessibilityState={{ selected: state.language === 'urdu' }}
            onPress={() => dispatch({ type: 'SELECT_LANGUAGE', language: 'urdu' })}
            style={({ pressed }) => [
              styles.languageCard,
              state.language === 'urdu' && styles.languageCardSelected,
              pressed && styles.choiceRowPressed,
            ]}
          >
            <View style={styles.languageCardTop}>
              <View style={styles.languageFlag}>
                <Text style={styles.languageFlagText}>ا</Text>
              </View>
              <View style={styles.languageCardCopy}>
                <Text style={styles.languageName}>اردو</Text>
                <Text style={styles.languageSubtitle}>
                  اپنی مادری زبان میں سیکھیں
                </Text>
              </View>
              <View
                style={[
                  styles.choiceIndicator,
                  state.language === 'urdu' && styles.choiceIndicatorSelected,
                ]}
              >
                {state.language === 'urdu' && (
                  <View style={styles.choiceIndicatorDot} />
                )}
              </View>
            </View>
          </Pressable>

          <Pressable
            testID="language-option-english"
            accessibilityRole="radio"
            accessibilityState={{ disabled: true }}
            disabled
            style={styles.languageCardDisabled}
          >
            <View style={styles.languageCardTop}>
              <View style={styles.languageFlagDisabled}>
                <Text style={styles.languageFlagTextDisabled}>A</Text>
              </View>
              <View style={styles.languageCardCopy}>
                <View style={styles.languageNameRow}>
                  <Text style={styles.languageNameDisabled}>English</Text>
                  <View style={styles.comingSoonBadge}>
                    <Text style={styles.comingSoonBadgeText}>جلد آ رہا ہے</Text>
                  </View>
                </View>
                <Text style={styles.languageSubtitleDisabled}>
                  English coming soon
                </Text>
              </View>
              <Text style={styles.languageLock}>🔒</Text>
            </View>
          </Pressable>
        </View>
      </ScrollView>
      <ScreenFooter>
        <PrimaryButton
          testID="language-continue-button"
          label="آگے بڑھیں"
          disabled={!isLanguageSelected(state)}
          onPress={() => dispatch({ type: 'CONTINUE' })}
        />
      </ScreenFooter>
    </View>
  );
}

function UstadIntroScreen({
  state,
  dispatch,
}: {
  state: OnboardingState;
  dispatch: React.Dispatch<OnboardingAction>;
}) {
  const progress = onboardingProgress(state);
  return (
    <View style={styles.screen}>
      <OnboardingHeader
        title="آپ کا استاد"
        stepLabel={`قدم ${toUrduDigits(progress.index + 1)} از ${toUrduDigits(
          progress.total,
        )}`}
        progress={progress.index / (progress.total - 1)}
        onBack={() => dispatch({ type: 'BACK' })}
      />
      <ScrollView
        contentContainerStyle={styles.ustadScroll}
        keyboardShouldPersistTaps="handled"
      >
        <UstadAvatar />
        <View style={styles.speechCard} testID="ustad-intro">
          <Text style={styles.speechGreeting}>السلام علیکم!</Text>
          <Text style={styles.speechTitle}>میں آپ کا استاد ہوں</Text>
          <Text style={styles.speechBody}>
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
          onPress={() => dispatch({ type: 'CONTINUE' })}
        />
      </ScreenFooter>
    </View>
  );
}

function QuestionScreen({
  state,
  dispatch,
}: {
  state: OnboardingState;
  dispatch: React.Dispatch<OnboardingAction>;
}) {
  const question = getCurrentQuestion(state);
  if (!question) {
    return null;
  }
  const progress = onboardingProgress(state);
  const isLast = state.questionIndex >= ONBOARDING_QUESTIONS.length - 1;
  const answered = isCurrentQuestionAnswered(state);
  let value = '';
  if (question.id === 'name') {
    value = state.profile.name;
  } else if (question.id === 'age') {
    value = state.profile.age;
  }

  return (
    <View style={styles.screen}>
      <OnboardingHeader
        title="آئیے آپ کو جانیں"
        stepLabel={`قدم ${toUrduDigits(progress.index + 1)} از ${toUrduDigits(
          progress.total,
        )}`}
        progress={progress.index / (progress.total - 1)}
        onBack={() => dispatch({ type: 'BACK' })}
      />
      <ScrollView
        contentContainerStyle={styles.screenScroll}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.questionTitle}>{question.title}</Text>
        <Text style={styles.questionHint}>{question.hint}</Text>

        {question.kind === 'choice' ? (
          <View style={styles.choiceList}>
            {question.choices?.map(option => (
              <ChoiceRow
                key={option.value}
                testID={`question-option-${option.value}`}
                option={option}
                selected={
                  question.id === 'education'
                    ? state.profile.education === option.value
                    : question.id === 'profession'
                    ? state.profile.profession === option.value
                    : state.profile.reason === option.value
                }
                onPress={() =>
                  dispatch({ type: 'SET_ANSWER', value: option.value })
                }
              />
            ))}
          </View>
        ) : (
          <TextInput
            testID="question-input"
            value={value}
            onChangeText={text => dispatch({ type: 'SET_ANSWER', value: text })}
            placeholder={question.placeholder}
            placeholderTextColor={colors.mutedForeground}
            keyboardType={question.kind === 'number' ? 'number-pad' : 'default'}
            returnKeyType="done"
            style={styles.textInput}
          />
        )}
      </ScrollView>
      <ScreenFooter>
        <PrimaryButton
          testID="question-continue-button"
          label={isLast ? 'آگے بڑھیں' : 'اگلا سوال'}
          disabled={!answered}
          onPress={() => dispatch({ type: 'CONTINUE' })}
        />
      </ScreenFooter>
    </View>
  );
}

function PlanScreen({
  state,
  dispatch,
}: {
  state: OnboardingState;
  dispatch: React.Dispatch<OnboardingAction>;
}) {
  const progress = onboardingProgress(state);
  const dailyMinutes = state.profile.dailyMinutes;

  return (
    <View style={styles.screen}>
      <OnboardingHeader
        title="آپ کا روزانہ کا معمول"
        stepLabel={`قدم ${toUrduDigits(progress.index + 1)} از ${toUrduDigits(
          progress.total,
        )}`}
        progress={progress.index / (progress.total - 1)}
        onBack={() => dispatch({ type: 'BACK' })}
      />
      <ScrollView
        contentContainerStyle={styles.screenScroll}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.questionTitle}>آپ روزانہ کتنا وقت دے سکتے ہیں؟</Text>
        <Text style={styles.questionHint}>
          تھوڑا وقت بھی مستقل مزاجی کے ساتھ بہترین نتائج دیتا ہے
        </Text>

        <View style={styles.choiceList}>
          {DAILY_MINUTE_OPTIONS.map(minutes => (
            <ChoiceRow
              key={minutes}
              testID={`plan-option-${minutes}`}
              option={{ value: String(minutes), label: `${toUrduDigits(minutes)} منٹ` }}
              selected={dailyMinutes === minutes}
              onPress={() =>
                dispatch({ type: 'SET_DAILY_MINUTES', minutes })
              }
            />
          ))}
        </View>

        {dailyMinutes != null && (
          <View style={styles.planEncouragement}>
            <Text style={styles.planEncouragementTitle}>
              بہت خوب، {state.profile.name.trim() || 'دوست'}!
            </Text>
            <Text style={styles.planEncouragementBody}>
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
          onPress={() => dispatch({ type: 'CONTINUE' })}
        />
      </ScreenFooter>
    </View>
  );
}

function DuaScreen({
  onContinue,
}: {
  onContinue: () => void;
}) {
  const intro = useRef(new Animated.Value(0)).current;
  const reveal = useRef(new Animated.Value(0)).current;
  const insets = useSafeAreaInsets();

  useEffect(() => {
    const animation = Animated.sequence([
      Animated.timing(intro, {
        toValue: 1,
        duration: 550,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(reveal, {
        toValue: 1,
        duration: 1500,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]);
    animation.start();
    return () => animation.stop();
  }, [intro, reveal]);

  const wordCount = DUA_WORDS.length;

  return (
    <View style={styles.duaScreen} testID="dua-screen">
      <View style={styles.duaCircleOne} />
      <View style={styles.duaCircleTwo} />
      <View style={styles.duaOrnamentTop} />
      <Animated.View
        style={[
          styles.duaContent,
          {
            opacity: intro,
            transform: [
              {
                scale: intro.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0.94, 1],
                }),
              },
              {
                translateY: intro.interpolate({
                  inputRange: [0, 1],
                  outputRange: [12, 0],
                }),
              },
            ],
          },
        ]}
      >
        <Text style={styles.duaEyebrow}>آپ کے سفر کی شروعات سے پہلے</Text>
        <View style={styles.duaCard}>
          <Animated.View
            style={[
              styles.duaOrnamentLine,
              { transform: [{ scaleX: reveal }] },
            ]}
          />
          <View style={styles.duaWordRow}>
            {DUA_WORDS.map((word, index) => {
              const start = index / wordCount;
              const end = start + 0.28;
              return (
                <Animated.Text
                  key={word}
                  style={[
                    styles.duaWord,
                    {
                      opacity: reveal.interpolate({
                        inputRange: [start, end],
                        outputRange: [0, 1],
                        extrapolate: 'clamp',
                      }),
                      transform: [
                        {
                          translateY: reveal.interpolate({
                            inputRange: [start, end],
                            outputRange: [10, 0],
                            extrapolate: 'clamp',
                          }),
                        },
                      ],
                    },
                  ]}
                >
                  {word}
                </Animated.Text>
              );
            })}
          </View>
          <Animated.Text
            style={[
              styles.duaTranslation,
              {
                opacity: reveal.interpolate({
                  inputRange: [0.62, 1],
                  outputRange: [0, 1],
                  extrapolate: 'clamp',
                }),
              },
            ]}
          >
            {DUA_TRANSLATION}
          </Animated.Text>
          <Animated.Text
            style={[
              styles.duaAmen,
              {
                opacity: reveal.interpolate({
                  inputRange: [0.78, 1],
                  outputRange: [0, 1],
                  extrapolate: 'clamp',
                }),
              },
            ]}
          >
            آمین
          </Animated.Text>
        </View>
        <Text style={styles.duaNote}>استاد آپ کے ساتھ ہیں — چلیں آپ کا سفر دیکھیں</Text>
      </Animated.View>
      <View
        style={[styles.duaFooter, { paddingBottom: Math.max(insets.bottom, 20) }]}
      >
        <PrimaryButton
          testID="dua-continue-button"
          label="آگے بڑھیں"
          onPress={onContinue}
        />
      </View>
    </View>
  );
}

function RoadmapScreen({
  state,
  onBack,
  onComplete,
}: {
  state: OnboardingState;
  onBack: () => void;
  onComplete: () => void;
}) {
  const progress = onboardingProgress(state);
  const tier = getEffortTier(state.profile.dailyMinutes);

  return (
    <View style={styles.screen} testID="journey-roadmap-screen">
      <OnboardingHeader
        title="آپ کا سیکھنے کا سفر"
        stepLabel={`قدم ${toUrduDigits(progress.index + 1)} از ${toUrduDigits(
          progress.total,
        )}`}
        progress={progress.index / (progress.total - 1)}
        onBack={onBack}
      />
      <ScrollView
        contentContainerStyle={styles.roadmapScroll}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.roadmapIntro}>
          یہ وہ راستہ ہے جو آپ کو قرآن کی زبان سمجھنے تک لے جائے گا۔
        </Text>

        <View style={styles.journeyTimeline}>
          {JOURNEY_STAGES.map((stage, index) => (
            <View key={stage.id} style={styles.journeyRow}>
              <View style={styles.journeyNodeCol}>
                <View
                  style={[
                    styles.journeyNode,
                    index === 0 && styles.journeyNodeActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.journeyNodeText,
                      index === 0 && styles.journeyNodeActiveText,
                    ]}
                  >
                    {toUrduDigits(index + 1)}
                  </Text>
                </View>
                {index < JOURNEY_STAGES.length - 1 && (
                  <View style={styles.journeyConnector} />
                )}
              </View>
              <View style={styles.journeyCard}>
                <Text style={styles.journeyStageTitle}>{stage.title}</Text>
                <Text style={styles.journeyStageBody}>{stage.body}</Text>
                <Text style={styles.journeyStageTag}>{stage.tag}</Text>
              </View>
            </View>
          ))}
        </View>

        <Text style={styles.effortHeading}>آپ کا روزانہ کا عزم</Text>
        <View style={styles.effortList}>
          {EFFORT_TIERS.map(item => {
            const active = tier?.id === item.id;
            return (
              <View
                key={item.id}
                style={[styles.effortRow, active && styles.effortRowActive]}
              >
                <View
                  style={[styles.effortDot, active && styles.effortDotActive]}
                />
                <View style={styles.effortCopy}>
                  <View style={styles.effortTitleRow}>
                    <Text style={styles.effortTitle}>
                      {item.title}
                    </Text>
                    <Text
                      style={[
                        styles.effortLabel,
                        active && styles.effortLabelActive,
                      ]}
                    >
                      {item.label}
                    </Text>
                  </View>
                  <Text style={styles.effortBody}>{item.body}</Text>
                </View>
              </View>
            );
          })}
        </View>

        {state.profile.dailyMinutes != null && (
          <View style={styles.roadmapEncouragement}>
            <Text style={styles.roadmapEncouragementTitle}>
              {state.profile.name.trim() || 'دوست'}، آپ نے روزانہ{' '}
              {toUrduDigits(state.profile.dailyMinutes)} منٹ کا عزم کیا ہے
            </Text>
            <Text style={styles.roadmapEncouragementBody}>
              مستقل مزاجی ہی وہ راز ہے جو تھوڑے وقت کو بھی بڑی منزل بنا دیتا
              ہے۔
            </Text>
          </View>
        )}
      </ScrollView>
      <ScreenFooter>
        <PrimaryButton
          testID="roadmap-start-button"
          label="سفر شروع کریں"
          onPress={onComplete}
        />
      </ScreenFooter>
    </View>
  );
}

export function OnboardingFlow({
  onComplete,
}: {
  onComplete: (profile: OnboardingProfile) => void;
}) {
  const [state, dispatch] = useReducer(
    onboardingReducer,
    undefined,
    createInitialOnboardingState,
  );
  const transition = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    transition.setValue(0);
    const animation = Animated.timing(transition, {
      toValue: 1,
      duration: 300,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [state.step, state.questionIndex, transition]);

  useEffect(() => {
    if (state.step !== 'splash') {
      return;
    }
    const timer = setTimeout(() => dispatch({ type: 'SPLASH_DONE' }), 1900);
    return () => clearTimeout(timer);
  }, [state.step]);

  let content: React.ReactNode = null;
  if (state.step === 'splash') {
    content = <SplashScreen />;
  } else if (state.step === 'language') {
    content = <LanguageScreen state={state} dispatch={dispatch} />;
  } else if (state.step === 'ustad') {
    content = <UstadIntroScreen state={state} dispatch={dispatch} />;
  } else if (state.step === 'questions') {
    content = <QuestionScreen state={state} dispatch={dispatch} />;
  } else if (state.step === 'plan') {
    content = <PlanScreen state={state} dispatch={dispatch} />;
  } else if (state.step === 'dua') {
    content = (
      <DuaScreen onContinue={() => dispatch({ type: 'CONTINUE' })} />
    );
  } else if (state.step === 'roadmap') {
    content = (
      <RoadmapScreen
        state={state}
        onBack={() => dispatch({ type: 'BACK' })}
        onComplete={() => onComplete(state.profile)}
      />
    );
  }

  return (
    <Animated.View
      style={[
        styles.root,
        {
          opacity: transition,
          transform: [
            {
              translateX: transition.interpolate({
                inputRange: [0, 1],
                outputRange: [-24, 0],
              }),
            },
          ],
        },
      ]}
    >
      {content}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  screenScroll: {
    paddingHorizontal: spacing[4],
    paddingTop: spacing[5],
    paddingBottom: spacing[6],
  },
  screenFooter: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    backgroundColor: colors.background,
    paddingHorizontal: spacing[4],
    paddingTop: spacing[3],
  },
  screenSubtitle: {
    ...fontStyles.arabic.regular,
    color: colors.neutral700,
    fontSize: fontSize[15],
    lineHeight: arabicLineHeight(fontSize[15]),
    textAlign: 'right',
    writingDirection: 'rtl',
    marginBottom: spacing[5],
  },
  header: {
    backgroundColor: colors.primary,
    paddingHorizontal: spacing[4],
    paddingBottom: spacing[3],
  },
  headerRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    minHeight: 48,
    gap: spacing[2],
  },
  headerBack: {
    width: 40,
    height: 40,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.onPrimarySubtle,
  },
  headerBackPressed: {
    backgroundColor: colors.onPrimaryBorder,
  },
  headerBackPlaceholder: {
    width: 40,
    height: 40,
  },
  headerBackText: {
    ...fontStyles.sans.bold,
    color: colors.onPrimary,
    fontSize: fontSize[24],
    lineHeight: bodyLineHeight(fontSize[24]),
  },
  headerTitleWrap: {
    flex: 1,
    alignItems: 'flex-end',
  },
  headerTitle: {
    ...fontStyles.arabic.bold,
    color: colors.onPrimary,
    fontSize: fontSize[20],
    lineHeight: arabicLineHeight(fontSize[20]),
    writingDirection: 'rtl',
  },
  headerCounter: {
    ...fontStyles.arabicLabel.semibold,
    color: colors.onPrimaryMuted,
    fontSize: fontSize[12],
    lineHeight: bodyLineHeight(fontSize[12]),
    writingDirection: 'rtl',
  },
  headerProgressTrack: {
    height: 6,
    borderRadius: radii.full,
    backgroundColor: colors.progressTrackOnPrimary,
    overflow: 'hidden',
    marginTop: spacing[2],
  },
  headerProgressFill: {
    alignSelf: 'flex-end',
    height: '100%',
    borderRadius: radii.full,
    backgroundColor: colors.accent,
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
  logoMark: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.accent,
    ...shadows.md,
  },
  logoGlyph: {
    ...fontStyles.arabic.bold,
    color: colors.onAccent,
  },
  splashScreen: {
    flex: 1,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  splashCircleOne: {
    position: 'absolute',
    width: 260,
    height: 260,
    borderRadius: radii.full,
    top: -110,
    right: -100,
    backgroundColor: colors.onPrimarySubtle,
  },
  splashCircleTwo: {
    position: 'absolute',
    width: 180,
    height: 180,
    borderRadius: radii.full,
    left: -80,
    bottom: -70,
    backgroundColor: colors.accentSoft,
  },
  splashContent: {
    alignItems: 'center',
    paddingHorizontal: spacing[6],
  },
  splashTitle: {
    ...fontStyles.arabic.bold,
    color: colors.onPrimary,
    fontSize: fontSize[32],
    lineHeight: arabicLineHeight(fontSize[32]),
    textAlign: 'center',
    writingDirection: 'rtl',
    marginTop: spacing[5],
  },
  splashSubtitle: {
    ...fontStyles.sans.semibold,
    color: colors.onPrimaryMuted,
    fontSize: fontSize[13],
    lineHeight: bodyLineHeight(fontSize[13]),
    letterSpacing: 2,
    marginTop: spacing[1],
  },
  splashFooter: {
    position: 'absolute',
    bottom: spacing[8],
  },
  splashFooterText: {
    ...fontStyles.arabicLabel.semibold,
    color: colors.onPrimaryMuted,
    fontSize: fontSize[13],
    lineHeight: bodyLineHeight(fontSize[13]),
    writingDirection: 'rtl',
  },
  languageList: {
    gap: spacing[3],
  },
  languageCard: {
    borderRadius: radii.lg,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.background,
    padding: spacing[4],
  },
  languageCardSelected: {
    borderColor: colors.accentBorder,
    backgroundColor: colors.accentSoft,
  },
  languageCardDisabled: {
    borderRadius: radii.lg,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.neutralSurface,
    padding: spacing[4],
    opacity: 0.72,
  },
  languageCardTop: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: spacing[3],
  },
  languageFlag: {
    width: 48,
    height: 48,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
  },
  languageFlagDisabled: {
    width: 48,
    height: 48,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.neutralSurfaceStrong,
  },
  languageFlagText: {
    ...fontStyles.arabic.bold,
    color: colors.onPrimary,
    fontSize: fontSize[24],
    lineHeight: arabicLineHeight(fontSize[24]),
  },
  languageFlagTextDisabled: {
    ...fontStyles.sans.bold,
    color: colors.mutedForeground,
    fontSize: fontSize[20],
    lineHeight: bodyLineHeight(fontSize[20]),
  },
  languageCardCopy: {
    flex: 1,
    alignItems: 'flex-end',
  },
  languageName: {
    ...fontStyles.arabic.bold,
    color: colors.primary,
    fontSize: fontSize[20],
    lineHeight: arabicLineHeight(fontSize[20]),
    writingDirection: 'rtl',
  },
  languageNameDisabled: {
    ...fontStyles.sans.bold,
    color: colors.neutral700,
    fontSize: fontSize[18],
    lineHeight: bodyLineHeight(fontSize[18]),
  },
  languageNameRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: spacing[2],
  },
  languageSubtitle: {
    ...fontStyles.arabicLabel.regular,
    color: colors.neutral700,
    fontSize: fontSize[13],
    lineHeight: arabicLineHeight(fontSize[13]),
    writingDirection: 'rtl',
    marginTop: spacing[1],
  },
  languageSubtitleDisabled: {
    ...fontStyles.sans.regular,
    color: colors.mutedForeground,
    fontSize: fontSize[12],
    lineHeight: bodyLineHeight(fontSize[12]),
    marginTop: spacing[1],
  },
  languageLock: {
    fontSize: fontSize[18],
    lineHeight: bodyLineHeight(fontSize[18]),
  },
  comingSoonBadge: {
    backgroundColor: colors.primarySoftStrong,
    borderRadius: radii.full,
    paddingHorizontal: spacing[2],
    paddingVertical: 2,
  },
  comingSoonBadgeText: {
    ...fontStyles.arabicLabel.semibold,
    color: colors.neutral700,
    fontSize: fontSize[12],
    lineHeight: bodyLineHeight(fontSize[12]),
    writingDirection: 'rtl',
  },
  choiceIndicator: {
    width: 24,
    height: 24,
    borderRadius: radii.full,
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  choiceIndicatorSelected: {
    borderColor: colors.accent,
  },
  choiceIndicatorDot: {
    width: 12,
    height: 12,
    borderRadius: radii.full,
    backgroundColor: colors.accent,
  },
  choiceRow: {
    minHeight: 58,
    borderRadius: radii.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.background,
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[3],
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: spacing[3],
  },
  choiceRowSelected: {
    borderColor: colors.accentBorder,
    backgroundColor: colors.accentSoft,
  },
  choiceRowPressed: {
    opacity: 0.85,
  },
  choiceLabel: {
    ...fontStyles.arabic.regular,
    color: colors.primary,
    fontSize: fontSize[16],
    lineHeight: arabicLineHeight(fontSize[16]),
    writingDirection: 'rtl',
    flex: 1,
    textAlign: 'right',
  },
  choiceLabelSelected: {
    ...fontStyles.arabic.semibold,
  },
  ustadScroll: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[6],
  },
  ustadAvatarHalo: {
    alignItems: 'center',
    marginBottom: spacing[6],
  },
  ustadAvatar: {
    width: 132,
    height: 132,
    borderRadius: radii.full,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.accentSoft,
  },
  ustadAvatarInner: {
    width: 104,
    height: 104,
    borderRadius: radii.full,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    borderWidth: 4,
    borderColor: colors.background,
    ...shadows.md,
  },
  ustadAvatarGlyph: {
    ...fontStyles.arabic.bold,
    color: colors.accent,
    fontSize: fontSize[36],
    lineHeight: arabicLineHeight(fontSize[36]),
  },
  ustadAvatarBadge: {
    position: 'absolute',
    bottom: -4,
    backgroundColor: colors.accent,
    borderRadius: radii.full,
    borderWidth: 3,
    borderColor: colors.background,
    paddingHorizontal: spacing[3],
    paddingVertical: 2,
  },
  ustadAvatarBadgeText: {
    ...fontStyles.arabicLabel.bold,
    color: colors.onAccent,
    fontSize: fontSize[12],
    lineHeight: bodyLineHeight(fontSize[12]),
    writingDirection: 'rtl',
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
  speechGreeting: {
    ...fontStyles.arabic.bold,
    color: colors.accent,
    fontSize: fontSize[16],
    lineHeight: arabicLineHeight(fontSize[16]),
    textAlign: 'center',
    writingDirection: 'rtl',
  },
  speechTitle: {
    ...fontStyles.arabic.bold,
    color: colors.primary,
    fontSize: fontSize[24],
    lineHeight: arabicLineHeight(fontSize[24]),
    textAlign: 'center',
    writingDirection: 'rtl',
    marginTop: spacing[2],
  },
  speechBody: {
    ...fontStyles.arabic.regular,
    color: colors.neutral700,
    fontSize: fontSize[15],
    lineHeight: arabicLineHeight(fontSize[15]),
    textAlign: 'center',
    writingDirection: 'rtl',
    marginTop: spacing[3],
  },
  questionTitle: {
    ...fontStyles.arabic.bold,
    color: colors.primary,
    fontSize: fontSize[26],
    lineHeight: arabicLineHeight(fontSize[26]),
    textAlign: 'right',
    writingDirection: 'rtl',
  },
  questionHint: {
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
  textInput: {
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
  planEncouragement: {
    marginTop: spacing[5],
    borderRadius: radii.lg,
    backgroundColor: colors.accentSoft,
    borderWidth: 1,
    borderColor: colors.accentBorder,
    padding: spacing[4],
  },
  planEncouragementTitle: {
    ...fontStyles.arabic.bold,
    color: colors.primary,
    fontSize: fontSize[18],
    lineHeight: arabicLineHeight(fontSize[18]),
    textAlign: 'right',
    writingDirection: 'rtl',
  },
  planEncouragementBody: {
    ...fontStyles.arabic.regular,
    color: colors.neutral700,
    fontSize: fontSize[14],
    lineHeight: arabicLineHeight(fontSize[14]),
    textAlign: 'right',
    writingDirection: 'rtl',
    marginTop: spacing[2],
  },
  duaScreen: {
    flex: 1,
    backgroundColor: colors.primary,
    paddingHorizontal: spacing[4],
    overflow: 'hidden',
  },
  duaCircleOne: {
    position: 'absolute',
    width: 260,
    height: 260,
    borderRadius: radii.full,
    top: -100,
    left: -110,
    backgroundColor: colors.onPrimarySubtle,
  },
  duaCircleTwo: {
    position: 'absolute',
    width: 220,
    height: 220,
    borderRadius: radii.full,
    right: -90,
    bottom: -80,
    backgroundColor: colors.accentSoft,
  },
  duaOrnamentTop: {
    position: 'absolute',
    top: 72,
    alignSelf: 'center',
    width: 5,
    height: 5,
    borderRadius: radii.full,
    backgroundColor: colors.accent,
  },
  duaContent: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  duaEyebrow: {
    ...fontStyles.arabicLabel.semibold,
    color: colors.onPrimaryMuted,
    fontSize: fontSize[13],
    lineHeight: bodyLineHeight(fontSize[13]),
    writingDirection: 'rtl',
    textAlign: 'center',
    marginBottom: spacing[4],
  },
  duaCard: {
    width: '100%',
    borderRadius: radii.xl,
    backgroundColor: colors.background,
    paddingVertical: spacing[8],
    paddingHorizontal: spacing[5],
    alignItems: 'center',
    ...shadows.md,
  },
  duaOrnamentLine: {
    width: 42,
    height: 3,
    borderRadius: radii.full,
    backgroundColor: colors.accent,
    marginBottom: spacing[5],
  },
  duaWordRow: {
    flexDirection: 'row-reverse',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignItems: 'center',
    gap: spacing[3],
  },
  duaWord: {
    ...fontStyles.arabic.bold,
    color: colors.primary,
    fontSize: fontSize[36],
    lineHeight: arabicLineHeight(fontSize[36]),
    textAlign: 'center',
    writingDirection: 'rtl',
  },
  duaTranslation: {
    ...fontStyles.arabic.regular,
    color: colors.neutral700,
    fontSize: fontSize[15],
    lineHeight: arabicLineHeight(fontSize[15]),
    textAlign: 'center',
    writingDirection: 'rtl',
    marginTop: spacing[4],
  },
  duaAmen: {
    ...fontStyles.arabic.bold,
    color: colors.accent,
    fontSize: fontSize[18],
    lineHeight: arabicLineHeight(fontSize[18]),
    textAlign: 'center',
    writingDirection: 'rtl',
    marginTop: spacing[3],
  },
  duaNote: {
    ...fontStyles.arabicLabel.regular,
    color: colors.onPrimaryMuted,
    fontSize: fontSize[13],
    lineHeight: bodyLineHeight(fontSize[13]),
    writingDirection: 'rtl',
    textAlign: 'center',
    marginTop: spacing[5],
  },
  duaFooter: {
    paddingHorizontal: 0,
  },
  roadmapScroll: {
    paddingHorizontal: spacing[4],
    paddingTop: spacing[5],
    paddingBottom: spacing[6],
  },
  roadmapIntro: {
    ...fontStyles.arabic.regular,
    color: colors.neutral700,
    fontSize: fontSize[15],
    lineHeight: arabicLineHeight(fontSize[15]),
    textAlign: 'right',
    writingDirection: 'rtl',
    marginBottom: spacing[5],
  },
  journeyTimeline: {
    marginBottom: spacing[6],
  },
  journeyRow: {
    flexDirection: 'row-reverse',
    alignItems: 'stretch',
  },
  journeyNodeCol: {
    width: 48,
    alignItems: 'center',
  },
  journeyNode: {
    width: 36,
    height: 36,
    borderRadius: radii.full,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.neutralSurface,
    borderWidth: 2,
    borderColor: colors.border,
  },
  journeyNodeActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  journeyNodeText: {
    ...fontStyles.arabicLabel.bold,
    color: colors.mutedForeground,
    fontSize: fontSize[14],
    lineHeight: bodyLineHeight(fontSize[14]),
    writingDirection: 'rtl',
  },
  journeyNodeActiveText: {
    color: colors.onPrimary,
  },
  journeyConnector: {
    flex: 1,
    width: 4,
    borderRadius: radii.full,
    backgroundColor: colors.border,
    marginVertical: spacing[1],
  },
  journeyCard: {
    flex: 1,
    borderRadius: radii.lg,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing[4],
    marginBottom: spacing[3],
    ...shadows.sm,
  },
  journeyStageTitle: {
    ...fontStyles.arabic.bold,
    color: colors.primary,
    fontSize: fontSize[18],
    lineHeight: arabicLineHeight(fontSize[18]),
    textAlign: 'right',
    writingDirection: 'rtl',
  },
  journeyStageBody: {
    ...fontStyles.arabic.regular,
    color: colors.neutral700,
    fontSize: fontSize[14],
    lineHeight: arabicLineHeight(fontSize[14]),
    textAlign: 'right',
    writingDirection: 'rtl',
    marginTop: spacing[1],
  },
  journeyStageTag: {
    ...fontStyles.arabicLabel.semibold,
    color: colors.accent,
    fontSize: fontSize[12],
    lineHeight: bodyLineHeight(fontSize[12]),
    writingDirection: 'rtl',
    marginTop: spacing[2],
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
  effortList: {
    gap: spacing[3],
  },
  effortRow: {
    flexDirection: 'row-reverse',
    alignItems: 'flex-start',
    gap: spacing[3],
    borderRadius: radii.lg,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.background,
    padding: spacing[4],
  },
  effortRowActive: {
    borderColor: colors.accentBorder,
    backgroundColor: colors.accentSoft,
  },
  effortDot: {
    width: 12,
    height: 12,
    borderRadius: radii.full,
    backgroundColor: colors.border,
    marginTop: 6,
  },
  effortDotActive: {
    backgroundColor: colors.accent,
  },
  effortCopy: {
    flex: 1,
    alignItems: 'flex-end',
  },
  effortTitleRow: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    justifyContent: 'space-between',
    alignSelf: 'stretch',
    gap: spacing[2],
  },
  effortTitle: {
    ...fontStyles.arabic.bold,
    color: colors.primary,
    fontSize: fontSize[16],
    lineHeight: arabicLineHeight(fontSize[16]),
    writingDirection: 'rtl',
    flexShrink: 1,
  },
  effortLabel: {
    ...fontStyles.arabicLabel.bold,
    color: colors.neutral500,
    fontSize: fontSize[12],
    lineHeight: bodyLineHeight(fontSize[12]),
    writingDirection: 'rtl',
  },
  effortLabelActive: {
    color: colors.accent,
  },
  effortBody: {
    ...fontStyles.arabic.regular,
    color: colors.neutral700,
    fontSize: fontSize[13],
    lineHeight: arabicLineHeight(fontSize[13]),
    textAlign: 'right',
    writingDirection: 'rtl',
    marginTop: spacing[1],
  },
  roadmapEncouragement: {
    marginTop: spacing[5],
    borderRadius: radii.lg,
    backgroundColor: colors.primary,
    padding: spacing[4],
  },
  roadmapEncouragementTitle: {
    ...fontStyles.arabic.bold,
    color: colors.onPrimary,
    fontSize: fontSize[16],
    lineHeight: arabicLineHeight(fontSize[16]),
    textAlign: 'right',
    writingDirection: 'rtl',
  },
  roadmapEncouragementBody: {
    ...fontStyles.arabic.regular,
    color: colors.onPrimaryMuted,
    fontSize: fontSize[14],
    lineHeight: arabicLineHeight(fontSize[14]),
    textAlign: 'right',
    writingDirection: 'rtl',
    marginTop: spacing[2],
  },
});
