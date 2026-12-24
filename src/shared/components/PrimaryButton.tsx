import React from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import {
  arabicLineHeight,
  bodyLineHeight,
  fontStyles,
  fontSize,
  radii,
  spacing,
} from '../theme/tokens';
import { useThemeStyles, type AppTheme } from '../theme/ThemeProvider';

interface PrimaryButtonProps {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  testID?: string;
}

export function PrimaryButton({
  label,
  onPress,
  disabled = false,
  testID,
}: PrimaryButtonProps) {
  const { styles } = useThemeStyles(createStyles);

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

const createStyles = ({ colors, shadows }: AppTheme) =>
  StyleSheet.create({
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
  });
