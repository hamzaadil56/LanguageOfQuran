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

interface ChoiceRowProps {
  option: { label: string };
  selected: boolean;
  onPress: () => void;
  testID: string;
}

export function ChoiceRow({
  option,
  selected,
  onPress,
  testID,
}: ChoiceRowProps) {
  const { styles } = useThemeStyles(createStyles);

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
      <Text
        style={[styles.choiceLabel, selected && styles.choiceLabelSelected]}
      >
        {option.label}
      </Text>
    </Pressable>
  );
}

const createStyles = ({ colors }: AppTheme) =>
  StyleSheet.create({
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
  });
