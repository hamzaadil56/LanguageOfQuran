import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import type { LessonResult } from '@loq/contracts';
import { pickLocalized } from '../../models/engine/types';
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

export function ResultCelebration({ result }: { result: LessonResult }) {
  const { styles } = useThemeStyles(createStyles);
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const animation = Animated.spring(progress, {
      toValue: 1,
      damping: 14,
      stiffness: 170,
      mass: 0.8,
      useNativeDriver: true,
    });
    animation.start();
    return () => {
      animation.stop();
    };
  }, [progress]);

  return (
    <Animated.View
      testID="engine-result-celebration"
      style={[
        styles.resultHero,
        {
          opacity: progress,
          transform: [
            {
              scale: progress.interpolate({
                inputRange: [0, 1],
                outputRange: [0.92, 1],
              }),
            },
          ],
        },
      ]}
    >
      <View testID="engine-confetti-1" style={styles.confettiOne} />
      <View testID="engine-confetti-2" style={styles.confettiTwo} />
      <View testID="engine-confetti-3" style={styles.confettiThree} />
      <Text style={styles.resultEmoji}>🎉</Text>
      <Text style={styles.resultTitle}>
        {pickLocalized(result.title) || 'مبارک ہو!'}
      </Text>
      {result.subtitle ? (
        <Text style={styles.resultSubtitle}>
          {pickLocalized(result.subtitle)}
        </Text>
      ) : null}
      <View style={styles.resultBadgeRow}>
        <View style={styles.resultBadge}>
          <Text style={styles.resultBadgeText}>
            {toUrduDigits(Math.round(result.percentage))}%
          </Text>
        </View>
        <View style={[styles.resultBadge, styles.resultBadgeGold]}>
          <Text style={[styles.resultBadgeText, styles.resultBadgeGoldText]}>
            {toUrduDigits(result.correct)} / {toUrduDigits(result.total)} درست
          </Text>
        </View>
        <View style={[styles.resultBadge, styles.resultBadgeGold]}>
          <Text style={[styles.resultBadgeText, styles.resultBadgeGoldText]}>
            +{toUrduDigits(result.xpEarned)} XP
          </Text>
        </View>
      </View>
    </Animated.View>
  );
}

const createStyles = ({ colors }: AppTheme) =>
  StyleSheet.create({
    resultHero: {
      backgroundColor: colors.brand,
      borderRadius: radii.xl,
      padding: spacing[6],
      alignItems: 'center',
      gap: spacing[2],
      overflow: 'hidden',
    },
    confettiOne: {
      position: 'absolute',
      width: 9,
      height: 20,
      borderRadius: radii.full,
      backgroundColor: colors.accent,
      left: '18%',
      top: 34,
      transform: [{ rotate: '25deg' }],
    },
    confettiTwo: {
      position: 'absolute',
      width: 10,
      height: 18,
      borderRadius: radii.full,
      backgroundColor: colors.onPrimaryMuted,
      right: '18%',
      top: 50,
      transform: [{ rotate: '-30deg' }],
    },
    confettiThree: {
      position: 'absolute',
      width: 10,
      height: 10,
      borderRadius: radii.full,
      backgroundColor: colors.accent,
      right: '26%',
      top: 20,
    },
    resultEmoji: {
      fontSize: fontSize[36],
    },
    resultTitle: {
      ...fontStyles.arabic.bold,
      color: colors.onPrimary,
      fontSize: fontSize[24],
      lineHeight: arabicLineHeight(fontSize[24]),
      textAlign: 'center',
      writingDirection: 'rtl',
    },
    resultSubtitle: {
      ...fontStyles.arabic.regular,
      color: colors.onPrimaryMuted,
      fontSize: fontSize[14],
      lineHeight: arabicLineHeight(fontSize[14]),
      textAlign: 'center',
      writingDirection: 'rtl',
    },
    resultBadgeRow: {
      flexDirection: 'row-reverse',
      flexWrap: 'wrap',
      justifyContent: 'center',
      gap: spacing[2],
      marginTop: spacing[2],
    },
    resultBadge: {
      backgroundColor: colors.accent,
      borderRadius: radii.full,
      paddingHorizontal: spacing[3],
      paddingVertical: 5,
    },
    resultBadgeGold: {
      backgroundColor: colors.onPrimarySubtle,
    },
    resultBadgeText: {
      ...fontStyles.arabicLabel.bold,
      color: colors.onAccent,
      fontSize: fontSize[12],
      lineHeight: arabicLineHeight(fontSize[12]),
      writingDirection: 'rtl',
    },
    resultBadgeGoldText: {
      color: colors.onPrimary,
    },
  });
