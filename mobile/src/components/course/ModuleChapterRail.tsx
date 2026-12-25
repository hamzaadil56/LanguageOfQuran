import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { JourneyChapter } from '../../models/journey/journeyMap';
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

interface ModuleChapterRailProps {
  chapters: JourneyChapter[];
  selectedModuleId: string | null;
  onSelect: (moduleId: string) => void;
}

const STATUS_LABELS: Record<JourneyChapter['status'], string> = {
  locked: 'بند',
  available: 'دستیاب',
  in_progress: 'جاری',
  completed: 'مکمل',
};

export function ModuleChapterRail({
  chapters,
  selectedModuleId,
  onSelect,
}: ModuleChapterRailProps) {
  const { styles } = useThemeStyles(createStyles);

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.content}
    >
      {chapters.map(chapter => {
        const locked = !chapter.canOpen;
        const selected = chapter.selected || chapter.id === selectedModuleId;
        const completed = chapter.status === 'completed';

        return (
          <Pressable
            key={chapter.id}
            testID={`module-chapter-${chapter.id}`}
            accessibilityRole="button"
            accessibilityLabel={`${chapter.title} — ${STATUS_LABELS[chapter.status]}`}
            accessibilityState={{ selected, disabled: locked }}
            disabled={locked}
            onPress={locked ? undefined : () => onSelect(chapter.id)}
            style={[
              styles.chip,
              selected && styles.chipSelected,
              completed && styles.chipCompleted,
              locked && styles.chipLocked,
            ]}
          >
            <View
              style={[
                styles.symbolBadge,
                selected && styles.symbolBadgeSelected,
                locked && styles.symbolBadgeLocked,
              ]}
            >
              <Text
                style={[
                  styles.symbol,
                  selected && styles.symbolSelected,
                  locked && styles.symbolLocked,
                ]}
              >
                {chapter.symbol}
              </Text>
            </View>

            <View style={styles.copy}>
              <View style={styles.titleRow}>
                <Text
                  numberOfLines={1}
                  style={[
                    styles.title,
                    selected && styles.titleSelected,
                    locked && styles.titleLocked,
                  ]}
                >
                  {chapter.title}
                </Text>
                {completed && !locked && (
                  <Text style={styles.check}>✓</Text>
                )}
              </View>
              <Text
                numberOfLines={1}
                style={[
                  styles.subLabel,
                  selected && styles.subLabelSelected,
                  locked && styles.subLabelLocked,
                ]}
              >
                {locked ? '🔒' : chapter.progressLabel}
              </Text>
            </View>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const createStyles = ({ colors }: AppTheme) =>
  StyleSheet.create({
    content: {
      gap: spacing[2],
      paddingHorizontal: spacing[4],
      paddingVertical: spacing[1],
    },
    chip: {
      flexDirection: 'row-reverse',
      alignItems: 'center',
      gap: spacing[2],
      minWidth: 144,
      borderRadius: radii.lg,
      backgroundColor: colors.canvasSurface,
      borderWidth: 1,
      borderColor: colors.canvasBorder,
      paddingHorizontal: spacing[3],
      paddingVertical: spacing[2],
    },
    chipSelected: {
      backgroundColor: colors.accentSoftStrong,
      borderColor: colors.accentBorder,
    },
    chipCompleted: {
      borderColor: colors.correctBorder,
    },
    chipLocked: {
      backgroundColor: colors.canvasSurfaceStrong,
      borderColor: colors.canvasBorder,
      opacity: 0.6,
    },
    symbolBadge: {
      width: 32,
      height: 32,
      borderRadius: radii.full,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.canvasSurfaceStrong,
    },
    symbolBadgeSelected: {
      backgroundColor: colors.accent,
    },
    symbolBadgeLocked: {
      backgroundColor: colors.nodeLockedFace,
    },
    symbol: {
      ...fontStyles.arabic.bold,
      color: colors.onCanvas,
      fontSize: fontSize[16],
      lineHeight: arabicLineHeight(fontSize[16]),
    },
    symbolSelected: {
      color: colors.onAccent,
    },
    symbolLocked: {
      color: colors.nodeLockedGlyph,
    },
    copy: {
      flex: 1,
      alignItems: 'flex-end',
    },
    titleRow: {
      flexDirection: 'row-reverse',
      alignItems: 'center',
      gap: spacing[1],
    },
    title: {
      ...fontStyles.arabicLabel.bold,
      color: colors.onCanvas,
      fontSize: fontSize[13],
      lineHeight: bodyLineHeight(fontSize[13]),
      writingDirection: 'rtl',
    },
    titleSelected: {
      color: colors.onCanvas,
    },
    titleLocked: {
      color: colors.onCanvasMuted,
    },
    check: {
      ...fontStyles.sans.bold,
      color: colors.correct,
      fontSize: fontSize[12],
      lineHeight: bodyLineHeight(fontSize[12]),
    },
    subLabel: {
      ...fontStyles.arabicLabel.regular,
      color: colors.onCanvasMuted,
      fontSize: fontSize[12],
      lineHeight: bodyLineHeight(fontSize[12]),
      writingDirection: 'rtl',
    },
    subLabelSelected: {
      color: colors.onCanvas,
    },
    subLabelLocked: {
      color: colors.onCanvasMuted,
    },
  });
