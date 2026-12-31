import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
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

export interface CompletionToastNotice {
  id: string;
  title: string;
  xp?: number;
}

export function CompletionToast({
  notice,
  onDismiss,
}: {
  notice: CompletionToastNotice;
  onDismiss?: () => void;
}) {
  const { styles } = useThemeStyles(createStyles);
  const insets = useSafeAreaInsets();
  const progress = useRef(new Animated.Value(0)).current;
  const onDismissRef = useRef(onDismiss);
  onDismissRef.current = onDismiss;

  useEffect(() => {
    progress.setValue(0);
    const animation = Animated.spring(progress, {
      toValue: 1,
      damping: 16,
      stiffness: 180,
      mass: 0.8,
      useNativeDriver: true,
    });
    animation.start();
    return () => {
      animation.stop();
    };
  }, [notice.id, progress]);

  useEffect(() => {
    const timer = setTimeout(() => {
      onDismissRef.current?.();
    }, 2200);
    return () => {
      clearTimeout(timer);
    };
  }, [notice.id]);

  return (
    <Animated.View
      pointerEvents="none"
      testID="completion-toast"
      style={[
        styles.toast,
        {
          top: insets.top + 64,
          opacity: progress,
          transform: [
            {
              translateY: progress.interpolate({
                inputRange: [0, 1],
                outputRange: [-18, 0],
              }),
            },
          ],
        },
      ]}
    >
      <View style={styles.check}>
        <Text style={styles.checkText}>✓</Text>
      </View>
      <View style={styles.copy}>
        <Text style={styles.title}>شاباش! {notice.title} مکمل</Text>
        <Text style={styles.meta}>اگلا پڑاؤ کھل گیا</Text>
      </View>
      {notice.xp != null ? (
        <Text style={styles.xp}>+{toUrduDigits(notice.xp)} XP</Text>
      ) : null}
    </Animated.View>
  );
}

const createStyles = ({ colors, shadows }: AppTheme) =>
  StyleSheet.create({
    toast: {
      position: 'absolute',
      left: spacing[4],
      right: spacing[4],
      flexDirection: 'row-reverse',
      alignItems: 'center',
      gap: spacing[3],
      backgroundColor: colors.brand,
      borderRadius: radii.xl,
      borderWidth: 1,
      borderColor: colors.onPrimaryBorder,
      paddingHorizontal: spacing[4],
      paddingVertical: spacing[3],
      ...shadows.md,
    },
    check: {
      width: 36,
      height: 36,
      borderRadius: radii.full,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.accent,
    },
    checkText: {
      ...fontStyles.sans.bold,
      color: colors.onAccent,
      fontSize: fontSize[20],
      lineHeight: bodyLineHeight(fontSize[20]),
    },
    copy: {
      flex: 1,
      alignItems: 'flex-end',
    },
    title: {
      ...fontStyles.arabic.bold,
      color: colors.onPrimary,
      fontSize: fontSize[16],
      lineHeight: arabicLineHeight(fontSize[16]),
      writingDirection: 'rtl',
    },
    meta: {
      ...fontStyles.arabicLabel.regular,
      color: colors.onPrimaryMuted,
      fontSize: fontSize[12],
      lineHeight: bodyLineHeight(fontSize[12]),
      writingDirection: 'rtl',
    },
    xp: {
      ...fontStyles.sans.bold,
      color: colors.accent,
      fontSize: fontSize[13],
      lineHeight: bodyLineHeight(fontSize[13]),
    },
  });
