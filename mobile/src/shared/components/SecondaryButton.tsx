import React from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import {
  arabicLineHeight,
  fontStyles,
  fontSize,
  radii,
  spacing,
} from '../theme/tokens';
import { useThemeStyles, type AppTheme } from '../theme/ThemeProvider';

interface SecondaryButtonProps {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  testID?: string;
}

export function SecondaryButton({
  label,
  onPress,
  disabled = false,
  testID,
}: SecondaryButtonProps) {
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
        styles.button,
        disabled && styles.buttonDisabled,
        pressed && !disabled && styles.buttonPressed,
      ]}
    >
      <Text style={[styles.label, disabled && styles.labelDisabled]}>
        {label}
      </Text>
    </Pressable>
  );
}

const createStyles = ({ colors }: AppTheme) =>
  StyleSheet.create({
    button: {
      minHeight: 52,
      borderRadius: radii.lg,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.background,
      borderWidth: 1.5,
      borderColor: colors.primaryBorder,
      paddingHorizontal: spacing[5],
    },
    buttonPressed: {
      backgroundColor: colors.primarySoft,
      transform: [{ scale: 0.992 }],
    },
    buttonDisabled: {
      backgroundColor: colors.neutralSurface,
      borderColor: colors.border,
    },
    label: {
      ...fontStyles.arabic.semibold,
      color: colors.primary,
      fontSize: fontSize[16],
      lineHeight: arabicLineHeight(fontSize[16]),
      textAlign: 'center',
      writingDirection: 'rtl',
    },
    labelDisabled: {
      color: colors.mutedForeground,
    },
  });
