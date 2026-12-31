import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { PrimaryButton } from '../../shared/components/PrimaryButton';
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

const DUA_WORDS = ['رَبِّ', 'يَسِّرْ', 'وَلَا', 'تُعَسِّرْ'];
const DUA_TRANSLATION = 'اے میرے رب! میرے لیے آسان فرما اور مشکل نہ بنا';

interface DuaPageProps {
  onContinue: () => void;
}

export function DuaPage({ onContinue }: DuaPageProps) {
  const { styles } = useThemeStyles(createStyles);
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
    <View style={styles.screen} testID="dua-screen">
      <View style={styles.circleOne} />
      <View style={styles.circleTwo} />
      <View style={styles.ornamentTop} />
      <Animated.View
        style={[
          styles.content,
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
        <Text style={styles.eyebrow}>آپ کے سفر کی شروعات سے پہلے</Text>
        <View style={styles.card}>
          <Animated.View
            style={[styles.ornamentLine, { transform: [{ scaleX: reveal }] }]}
          />
          <View style={styles.wordRow}>
            {DUA_WORDS.map((word, index) => {
              const start = index / wordCount;
              const end = start + 0.28;
              return (
                <Animated.Text
                  key={word}
                  style={[
                    styles.word,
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
              styles.translation,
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
              styles.amen,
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
        <Text style={styles.note}>
          استاد آپ کے ساتھ ہیں — چلیں آپ کا سفر دیکھیں
        </Text>
      </Animated.View>
      <View
        style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 20) }]}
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

const createStyles = ({ colors, shadows }: AppTheme) =>
  StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: colors.brand,
      paddingHorizontal: spacing[4],
      overflow: 'hidden',
    },
    circleOne: {
      position: 'absolute',
      width: 260,
      height: 260,
      borderRadius: radii.full,
      top: -100,
      left: -110,
      backgroundColor: colors.onPrimarySubtle,
    },
    circleTwo: {
      position: 'absolute',
      width: 220,
      height: 220,
      borderRadius: radii.full,
      right: -90,
      bottom: -80,
      backgroundColor: colors.accentSoft,
    },
    ornamentTop: {
      position: 'absolute',
      top: 72,
      alignSelf: 'center',
      width: 5,
      height: 5,
      borderRadius: radii.full,
      backgroundColor: colors.accent,
    },
    content: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
    },
    eyebrow: {
      ...fontStyles.arabicLabel.semibold,
      color: colors.onPrimaryMuted,
      fontSize: fontSize[13],
      lineHeight: bodyLineHeight(fontSize[13]),
      writingDirection: 'rtl',
      textAlign: 'center',
      marginBottom: spacing[4],
    },
    card: {
      width: '100%',
      borderRadius: radii.xl,
      backgroundColor: colors.background,
      paddingVertical: spacing[8],
      paddingHorizontal: spacing[5],
      alignItems: 'center',
      ...shadows.md,
    },
    ornamentLine: {
      width: 42,
      height: 3,
      borderRadius: radii.full,
      backgroundColor: colors.accent,
      marginBottom: spacing[5],
    },
    wordRow: {
      flexDirection: 'row-reverse',
      flexWrap: 'wrap',
      justifyContent: 'center',
      alignItems: 'center',
      gap: spacing[3],
    },
    word: {
      ...fontStyles.arabic.bold,
      color: colors.primary,
      fontSize: fontSize[36],
      lineHeight: arabicLineHeight(fontSize[36]),
      textAlign: 'center',
      writingDirection: 'rtl',
    },
    translation: {
      ...fontStyles.arabic.regular,
      color: colors.neutral700,
      fontSize: fontSize[15],
      lineHeight: arabicLineHeight(fontSize[15]),
      textAlign: 'center',
      writingDirection: 'rtl',
      marginTop: spacing[4],
    },
    amen: {
      ...fontStyles.arabic.bold,
      color: colors.accent,
      fontSize: fontSize[18],
      lineHeight: arabicLineHeight(fontSize[18]),
      textAlign: 'center',
      writingDirection: 'rtl',
      marginTop: spacing[3],
    },
    note: {
      ...fontStyles.arabicLabel.regular,
      color: colors.onPrimaryMuted,
      fontSize: fontSize[13],
      lineHeight: bodyLineHeight(fontSize[13]),
      writingDirection: 'rtl',
      textAlign: 'center',
      marginTop: spacing[5],
    },
    footer: {
      paddingHorizontal: 0,
    },
  });
