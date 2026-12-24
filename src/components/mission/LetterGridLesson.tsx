import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { LetterCard } from '../../models/mission';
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
import { useLessonExplorerViewModel } from '../../viewmodels/mission/useLessonExplorerViewModel';
import { MissionAudioButton } from './MissionAudioButton';

interface LetterGridLessonProps {
  letters: LetterCard[];
  caption: string;
}

export function LetterGridLesson({ letters, caption }: LetterGridLessonProps) {
  const { styles } = useThemeStyles(createStyles);
  const { selectedIndex, selectedItem, selectItem } =
    useLessonExplorerViewModel(letters);
  const rows = Array.from({ length: Math.ceil(letters.length / 7) }, (_, row) =>
    letters.slice(row * 7, row * 7 + 7),
  );
  const selected = selectedItem ?? letters[0];

  if (!selected) {
    return null;
  }

  return (
    <View>
      <Text style={styles.caption}>{caption}</Text>
      <View style={styles.grid}>
        {rows.map((row, rowIndex) => (
          <View key={`letter-row-${rowIndex}`} style={styles.row}>
            {row.map((letter, columnIndex) => {
              const index = rowIndex * 7 + columnIndex;
              const selectedCell = index === selectedIndex;
              return (
                <Pressable
                  key={letter.glyph}
                  accessibilityRole="button"
                  accessibilityLabel={`حرف ${letter.name}`}
                  onPress={() => selectItem(index)}
                  style={({ pressed }) => [
                    styles.cell,
                    selectedCell && styles.cellSelected,
                    pressed && styles.pressedOpacity,
                  ]}
                >
                  <Text
                    style={[styles.glyph, selectedCell && styles.glyphSelected]}
                  >
                    {letter.glyph}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        ))}
      </View>
      <View style={styles.inspector}>
        <View style={styles.inspectorGlyphWrap}>
          <Text style={styles.inspectorGlyph}>{selected.glyph}</Text>
        </View>
        <View style={styles.inspectorCopy}>
          <Text style={styles.inspectorLabel}>حرف کا نام</Text>
          <Text style={styles.inspectorName}>{selected.name}</Text>
        </View>
        <MissionAudioButton audioKey={selected.audioKey} />
      </View>
    </View>
  );
}

const createStyles = ({ colors }: AppTheme) =>
  StyleSheet.create({
    caption: {
      ...fontStyles.arabic.regular,
      color: colors.mutedForeground,
      fontSize: fontSize[13],
      lineHeight: arabicLineHeight(fontSize[13]),
      textAlign: 'right',
      writingDirection: 'rtl',
      marginBottom: spacing[2],
    },
    grid: {
      gap: spacing[1],
      backgroundColor: colors.neutralSurface,
      padding: spacing[2],
      borderRadius: radii.lg,
    },
    row: {
      flexDirection: 'row-reverse',
      gap: spacing[1],
    },
    cell: {
      flex: 1,
      maxWidth: 50,
      aspectRatio: 0.82,
      borderRadius: radii.sm,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.background,
      borderWidth: 1,
      borderColor: colors.border,
    },
    cellSelected: {
      backgroundColor: colors.accentSoft,
      borderColor: colors.accent,
      transform: [{ translateY: -1 }],
    },
    pressedOpacity: {
      opacity: 0.8,
    },
    glyph: {
      ...fontStyles.arabic.bold,
      color: colors.primary,
      fontSize: fontSize[24],
      lineHeight: arabicLineHeight(fontSize[24]),
    },
    glyphSelected: {
      color: colors.primary,
    },
    inspector: {
      flexDirection: 'row-reverse',
      alignItems: 'center',
      gap: spacing[2],
      backgroundColor: colors.brand,
      borderRadius: radii.lg,
      padding: spacing[3],
      marginTop: spacing[2],
    },
    inspectorGlyphWrap: {
      width: 56,
      height: 56,
      borderRadius: radii.md,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.onPrimarySubtle,
      borderWidth: 1,
      borderColor: colors.onPrimaryBorder,
    },
    inspectorGlyph: {
      ...fontStyles.arabic.bold,
      color: colors.onPrimary,
      fontSize: fontSize[28],
      lineHeight: arabicLineHeight(fontSize[28]),
    },
    inspectorCopy: {
      flex: 1,
      alignItems: 'flex-end',
    },
    inspectorLabel: {
      ...fontStyles.arabicLabel.semibold,
      color: colors.onPrimaryMuted,
      fontSize: fontSize[12],
      lineHeight: bodyLineHeight(fontSize[12]),
      writingDirection: 'rtl',
    },
    inspectorName: {
      ...fontStyles.arabic.bold,
      color: colors.onPrimary,
      fontSize: fontSize[24],
      lineHeight: arabicLineHeight(fontSize[24]),
    },
  });
