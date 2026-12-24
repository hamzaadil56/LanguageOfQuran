import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { AudioKey, ConceptStationDefinition } from '../../models/mission';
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
import { getStationIcon } from '../../viewmodels/mission/missionPresentation';

interface ConceptIntroProps {
  station: ConceptStationDefinition;
  introAudio: AudioKey | null;
  onPlayAudio: (audioKey: AudioKey) => void;
}

export function ConceptIntro({
  station,
  introAudio,
  onPlayAudio,
}: ConceptIntroProps) {
  const { styles } = useThemeStyles(createStyles);

  return (
    <View style={styles.introStep}>
      <Pressable
        testID="intro-audio-button"
        accessibilityRole="button"
        accessibilityLabel="تلفظ سنیں"
        accessibilityState={{ disabled: !introAudio }}
        disabled={!introAudio}
        onPress={() => introAudio && onPlayAudio(introAudio)}
        style={({ pressed }) => [
          styles.glyphOuter,
          pressed && styles.glyphPressed,
        ]}
      >
        <View style={styles.glyphCircle}>
          <Text style={styles.glyph}>{getStationIcon(station)}</Text>
        </View>
        {introAudio && (
          <View style={styles.audioBadge}>
            <Text style={styles.audioIcon}>♪</Text>
            <Text style={styles.audioText}>تلفظ سنیں</Text>
          </View>
        )}
      </Pressable>
      <Text style={styles.eyebrow}>{station.eyebrow}</Text>
      <Text style={styles.title}>{station.title}</Text>
      <Text style={styles.body}>{station.body}</Text>
      {introAudio && (
        <Text style={styles.tapHint}>
          {station.display.type === 'letter_grid'
            ? 'پہلے حرف کا تلفظ سننے کے لیے دائرے پر ٹیپ کریں۔'
            : 'پہلی حرکت کا تلفظ سننے کے لیے دائرے پر ٹیپ کریں۔'}
        </Text>
      )}
    </View>
  );
}

const createStyles = ({ colors, shadows }: AppTheme) =>
  StyleSheet.create({
    introStep: {
      alignItems: 'center',
    },
    glyphOuter: {
      width: 152,
      height: 152,
      borderRadius: radii.full,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.accentSoft,
      marginBottom: spacing[6],
    },
    glyphPressed: {
      transform: [{ scale: 0.97 }],
    },
    glyphCircle: {
      width: 108,
      height: 108,
      borderRadius: radii.full,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.brand,
      borderWidth: 4,
      borderColor: colors.background,
      ...shadows.md,
    },
    glyph: {
      ...fontStyles.arabic.bold,
      color: colors.onPrimary,
      fontSize: fontSize[36],
      lineHeight: arabicLineHeight(fontSize[36]),
    },
    audioBadge: {
      position: 'absolute',
      bottom: -2,
      flexDirection: 'row-reverse',
      alignItems: 'center',
      gap: spacing[1],
      borderRadius: radii.full,
      backgroundColor: colors.accent,
      borderWidth: 3,
      borderColor: colors.background,
      paddingHorizontal: spacing[3],
      paddingVertical: spacing[1],
    },
    audioIcon: {
      ...fontStyles.sans.bold,
      color: colors.onAccent,
      fontSize: fontSize[14],
      lineHeight: bodyLineHeight(fontSize[14]),
    },
    audioText: {
      ...fontStyles.arabicLabel.bold,
      color: colors.onAccent,
      fontSize: fontSize[12],
      lineHeight: bodyLineHeight(fontSize[12]),
      writingDirection: 'rtl',
    },
    eyebrow: {
      ...fontStyles.arabicLabel.bold,
      color: colors.primary,
      fontSize: fontSize[12],
      lineHeight: bodyLineHeight(fontSize[12]),
      textAlign: 'center',
      writingDirection: 'rtl',
      marginBottom: spacing[2],
    },
    title: {
      ...fontStyles.arabic.bold,
      color: colors.primary,
      fontSize: fontSize[28],
      lineHeight: arabicLineHeight(fontSize[28]),
      textAlign: 'center',
      writingDirection: 'rtl',
    },
    body: {
      ...fontStyles.arabic.regular,
      color: colors.neutral700,
      fontSize: fontSize[15],
      lineHeight: arabicLineHeight(fontSize[15]),
      textAlign: 'center',
      writingDirection: 'rtl',
      marginTop: spacing[2],
    },
    tapHint: {
      ...fontStyles.arabicLabel.semibold,
      color: colors.primary,
      fontSize: fontSize[12],
      lineHeight: arabicLineHeight(fontSize[12]),
      textAlign: 'center',
      writingDirection: 'rtl',
      marginTop: spacing[3],
    },
  });
