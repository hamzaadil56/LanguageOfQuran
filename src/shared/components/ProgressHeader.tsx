import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  arabicLineHeight,
  bodyLineHeight,
  fontStyles,
  fontSize,
  radii,
  spacing,
} from '../theme/tokens';
import { useThemeStyles, type AppTheme } from '../theme/ThemeProvider';

interface ProgressHeaderProps {
  title: string;
  stepLabel: string;
  progress: number;
  onBack?: () => void;
  backButtonTestID?: string;
  backAccessibilityLabel?: string;
}

export function ProgressHeader({
  title,
  stepLabel,
  progress,
  onBack,
  backButtonTestID = 'page-back-button',
  backAccessibilityLabel = 'واپس جائیں',
}: ProgressHeaderProps) {
  const insets = useSafeAreaInsets();
  const { styles } = useThemeStyles(createStyles);
  const fillWidth = `${Math.max(4, Math.min(100, progress * 100))}%`;

  return (
    <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
      <View style={styles.headerRow}>
        {onBack ? (
          <Pressable
            testID={backButtonTestID}
            accessibilityRole="button"
            accessibilityLabel={backAccessibilityLabel}
            onPress={onBack}
            style={({ pressed }) => [
              styles.backButton,
              pressed && styles.backButtonPressed,
            ]}
          >
            <Text style={styles.backButtonText}>→</Text>
          </Pressable>
        ) : (
          <View style={styles.backButtonPlaceholder} />
        )}
        <View style={styles.titleWrap}>
          <Text style={styles.title}>{title}</Text>
        </View>
        <Text style={styles.counter}>{stepLabel}</Text>
      </View>
      <View style={styles.progressTrack}>
        <View style={[styles.progressFill, { width: fillWidth }]} />
      </View>
    </View>
  );
}

const createStyles = ({ colors }: AppTheme) =>
  StyleSheet.create({
    header: {
      backgroundColor: colors.brand,
      paddingHorizontal: spacing[4],
      paddingBottom: spacing[3],
    },
    headerRow: {
      flexDirection: 'row-reverse',
      alignItems: 'center',
      minHeight: 48,
      gap: spacing[2],
    },
    backButton: {
      width: 40,
      height: 40,
      borderRadius: radii.md,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.onPrimarySubtle,
    },
    backButtonPressed: {
      backgroundColor: colors.onPrimaryBorder,
    },
    backButtonPlaceholder: {
      width: 40,
      height: 40,
    },
    backButtonText: {
      ...fontStyles.sans.bold,
      color: colors.onPrimary,
      fontSize: fontSize[24],
      lineHeight: bodyLineHeight(fontSize[24]),
    },
    titleWrap: {
      flex: 1,
      alignItems: 'flex-end',
    },
    title: {
      ...fontStyles.arabic.bold,
      color: colors.onPrimary,
      fontSize: fontSize[20],
      lineHeight: arabicLineHeight(fontSize[20]),
      writingDirection: 'rtl',
    },
    counter: {
      ...fontStyles.arabicLabel.semibold,
      color: colors.onPrimaryMuted,
      fontSize: fontSize[12],
      lineHeight: bodyLineHeight(fontSize[12]),
      writingDirection: 'rtl',
    },
    progressTrack: {
      height: 6,
      borderRadius: radii.full,
      backgroundColor: colors.progressTrackOnPrimary,
      overflow: 'hidden',
      marginTop: spacing[2],
    },
    progressFill: {
      alignSelf: 'flex-end',
      height: '100%',
      borderRadius: radii.full,
      backgroundColor: colors.accent,
    },
  });
