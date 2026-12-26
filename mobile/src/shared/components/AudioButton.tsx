import React from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import {
  bodyLineHeight,
  fontStyles,
  fontSize,
  radii,
  spacing,
} from '../theme/tokens';
import { useThemeStyles, type AppTheme } from '../theme/ThemeProvider';

interface AudioButtonProps {
  onPress: () => void;
  accessibilityLabel?: string;
  compact?: boolean;
}

export function AudioButton({
  onPress,
  accessibilityLabel = 'تلفظ سنیں',
  compact = false,
}: AudioButtonProps) {
  const { styles } = useThemeStyles(createStyles);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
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

const createStyles = ({ colors }: AppTheme) =>
  StyleSheet.create({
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
  });
