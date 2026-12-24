import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet } from 'react-native';
import type { OnboardingProfile } from '../../models/onboarding';
import {
  useThemeStyles,
  type AppTheme,
} from '../../shared/theme/ThemeProvider';
import { useOnboardingViewModel } from '../../viewmodels/onboarding/useOnboardingViewModel';
import { DailyPlanPage } from './DailyPlanPage';
import { DuaPage } from './DuaPage';
import { JourneyRoadmapPage } from './JourneyRoadmapPage';
import { LanguageSelectionPage } from './LanguageSelectionPage';
import { QuestionsPage } from './QuestionsPage';
import { SplashPage } from './SplashPage';
import { UstadIntroPage } from './UstadIntroPage';

interface OnboardingPageProps {
  onComplete: (profile: OnboardingProfile) => void;
}

export function OnboardingPage({ onComplete }: OnboardingPageProps) {
  const { styles } = useThemeStyles(createStyles);
  const model = useOnboardingViewModel(onComplete);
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
  }, [model.state.step, model.state.questionIndex, transition]);

  let content: React.ReactNode = null;
  switch (model.state.step) {
    case 'splash':
      content = <SplashPage />;
      break;
    case 'language':
      content = <LanguageSelectionPage model={model} />;
      break;
    case 'ustad':
      content = <UstadIntroPage model={model} />;
      break;
    case 'questions':
      content = <QuestionsPage model={model} />;
      break;
    case 'plan':
      content = <DailyPlanPage model={model} />;
      break;
    case 'dua':
      content = <DuaPage onContinue={model.actions.continue} />;
      break;
    case 'roadmap':
      content = <JourneyRoadmapPage model={model} />;
      break;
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

const createStyles = ({ colors }: AppTheme) =>
  StyleSheet.create({
    root: {
      flex: 1,
      backgroundColor: colors.background,
    },
  });
