import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { LogoMark } from '../../shared/components/LogoMark';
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

export function SplashPage() {
  const { styles } = useThemeStyles(createStyles);
  const intro = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const animation = Animated.timing(intro, {
      toValue: 1,
      duration: 700,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [intro]);

  return (
    <View style={styles.screen} testID="splash-screen">
      <View style={styles.circleOne} />
      <View style={styles.circleTwo} />
      <Animated.View
        style={[
          styles.content,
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
        <Text style={styles.title}>زبانِ قرآن</Text>
        <Text style={styles.subtitle}>Language of Quran</Text>
      </Animated.View>
      <View style={styles.footer}>
        <Text style={styles.footerText}>قرآن کی زبان سیکھیں</Text>
      </View>
    </View>
  );
}

const createStyles = ({ colors }: AppTheme) =>
  StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: colors.brand,
      alignItems: 'center',
      justifyContent: 'center',
      overflow: 'hidden',
    },
    circleOne: {
      position: 'absolute',
      width: 260,
      height: 260,
      borderRadius: radii.full,
      top: -110,
      right: -100,
      backgroundColor: colors.onPrimarySubtle,
    },
    circleTwo: {
      position: 'absolute',
      width: 180,
      height: 180,
      borderRadius: radii.full,
      left: -80,
      bottom: -70,
      backgroundColor: colors.accentSoft,
    },
    content: {
      alignItems: 'center',
      paddingHorizontal: spacing[6],
    },
    title: {
      ...fontStyles.arabic.bold,
      color: colors.onPrimary,
      fontSize: fontSize[32],
      lineHeight: arabicLineHeight(fontSize[32]),
      textAlign: 'center',
      writingDirection: 'rtl',
      marginTop: spacing[5],
    },
    subtitle: {
      ...fontStyles.sans.semibold,
      color: colors.onPrimaryMuted,
      fontSize: fontSize[13],
      lineHeight: bodyLineHeight(fontSize[13]),
      letterSpacing: 2,
      marginTop: spacing[1],
    },
    footer: {
      position: 'absolute',
      bottom: spacing[8],
    },
    footerText: {
      ...fontStyles.arabicLabel.semibold,
      color: colors.onPrimaryMuted,
      fontSize: fontSize[13],
      lineHeight: bodyLineHeight(fontSize[13]),
      writingDirection: 'rtl',
    },
  });
