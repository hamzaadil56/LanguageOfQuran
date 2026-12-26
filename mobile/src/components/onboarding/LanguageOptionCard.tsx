import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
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

interface LanguageOptionCardProps {
  controlTestID: string;
  glyph: string;
  name: string;
  description: string;
  selected: boolean;
  disabled?: boolean;
  badge?: string;
  script?: 'arabic' | 'latin';
  onPress?: () => void;
}

export function LanguageOptionCard({
  controlTestID,
  glyph,
  name,
  description,
  selected,
  disabled = false,
  badge,
  script = 'arabic',
  onPress,
}: LanguageOptionCardProps) {
  const { styles } = useThemeStyles(createStyles);
  const isLatin = script === 'latin';

  if (disabled) {
    return (
      <Pressable
        testID={controlTestID}
        accessibilityRole="radio"
        accessibilityState={{ disabled: true }}
        disabled
        style={styles.cardDisabled}
      >
        <View style={styles.cardTop}>
          <View style={styles.flagDisabled}>
            <Text style={styles.flagTextDisabled}>{glyph}</Text>
          </View>
          <View style={styles.copy}>
            <View style={styles.nameRow}>
              <Text style={styles.nameDisabled}>{name}</Text>
              {badge && (
                <View style={styles.comingSoonBadge}>
                  <Text style={styles.comingSoonBadgeText}>{badge}</Text>
                </View>
              )}
            </View>
            <Text style={styles.subtitleDisabled}>{description}</Text>
          </View>
          <Text style={styles.lock}>🔒</Text>
        </View>
      </Pressable>
    );
  }

  return (
    <Pressable
      testID={controlTestID}
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        selected && styles.cardSelected,
        pressed && styles.cardPressed,
      ]}
    >
      <View style={styles.cardTop}>
        <View style={styles.flag}>
          <Text style={isLatin ? styles.flagTextLatin : styles.flagText}>
            {glyph}
          </Text>
        </View>
        <View style={styles.copy}>
          <Text style={styles.name}>{name}</Text>
          <Text style={styles.subtitle}>{description}</Text>
        </View>
      </View>
    </Pressable>
  );
}

const createStyles = ({ colors }: AppTheme) =>
  StyleSheet.create({
    card: {
      borderRadius: radii.lg,
      borderWidth: 1.5,
      borderColor: colors.border,
      backgroundColor: colors.background,
      padding: spacing[4],
    },
    cardSelected: {
      borderColor: colors.accentBorder,
      backgroundColor: colors.accentSoft,
    },
    cardDisabled: {
      borderRadius: radii.lg,
      borderWidth: 1.5,
      borderColor: colors.border,
      backgroundColor: colors.neutralSurface,
      padding: spacing[4],
      opacity: 0.72,
    },
    cardPressed: {
      opacity: 0.85,
    },
    cardTop: {
      flexDirection: 'row-reverse',
      alignItems: 'center',
      gap: spacing[3],
    },
    flag: {
      width: 48,
      height: 48,
      borderRadius: radii.md,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.brand,
    },
    flagDisabled: {
      width: 48,
      height: 48,
      borderRadius: radii.md,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.neutralSurfaceStrong,
    },
    flagText: {
      ...fontStyles.arabic.bold,
      color: colors.onPrimary,
      fontSize: fontSize[24],
      lineHeight: arabicLineHeight(fontSize[24]),
    },
    flagTextLatin: {
      ...fontStyles.sans.bold,
      color: colors.onPrimary,
      fontSize: fontSize[24],
      lineHeight: bodyLineHeight(fontSize[24]),
    },
    flagTextDisabled: {
      ...fontStyles.sans.bold,
      color: colors.mutedForeground,
      fontSize: fontSize[20],
      lineHeight: bodyLineHeight(fontSize[20]),
    },
    copy: {
      flex: 1,
      alignItems: 'flex-end',
    },
    name: {
      ...fontStyles.arabic.bold,
      color: colors.primary,
      fontSize: fontSize[20],
      lineHeight: arabicLineHeight(fontSize[20]),
      writingDirection: 'rtl',
    },
    nameDisabled: {
      ...fontStyles.sans.bold,
      color: colors.neutral700,
      fontSize: fontSize[18],
      lineHeight: bodyLineHeight(fontSize[18]),
    },
    nameRow: {
      flexDirection: 'row-reverse',
      alignItems: 'center',
      gap: spacing[2],
    },
    subtitle: {
      ...fontStyles.arabicLabel.regular,
      color: colors.neutral700,
      fontSize: fontSize[13],
      lineHeight: arabicLineHeight(fontSize[13]),
      writingDirection: 'rtl',
      marginTop: spacing[1],
    },
    subtitleDisabled: {
      ...fontStyles.sans.regular,
      color: colors.mutedForeground,
      fontSize: fontSize[12],
      lineHeight: bodyLineHeight(fontSize[12]),
      marginTop: spacing[1],
    },
    lock: {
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
  });
