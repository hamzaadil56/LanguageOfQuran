import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { HarakaCard } from '../../models/mission';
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

interface HarakatLessonProps {
  items: HarakaCard[];
  caption: string;
}

export function HarakatLesson({ items, caption }: HarakatLessonProps) {
  const { styles } = useThemeStyles(createStyles);
  const { selectedIndex, selectedItem, selectItem } =
    useLessonExplorerViewModel(items);
  const selected = selectedItem ?? items[0];

  if (!selected) {
    return null;
  }

  return (
    <View>
      <Text style={styles.caption}>{caption}</Text>
      <View style={styles.row}>
        {items.map((item, index) => {
          const selectedCell = index === selectedIndex;
          return (
            <Pressable
              key={item.form}
              accessibilityRole="button"
              accessibilityLabel={`${item.urduName} ${item.arabicName}`}
              onPress={() => selectItem(index)}
              style={({ pressed }) => [
                styles.card,
                selectedCell && styles.cardSelected,
                pressed && styles.pressedOpacity,
              ]}
            >
              <Text style={styles.form}>{item.form}</Text>
              <Text style={styles.urduName}>{item.urduName}</Text>
              <Text style={styles.arabicName}>{item.arabicName}</Text>
            </Pressable>
          );
        })}
      </View>
      <View style={styles.inspector}>
        <View style={styles.inspectorTop}>
          <View style={styles.inspectorCopy}>
            <Text style={styles.inspectorLabel}>
              {selected.urduName} — {selected.arabicName}
            </Text>
            <Text style={styles.adjective}>{selected.adjective}</Text>
          </View>
          <MissionAudioButton audioKey={selected.audioKey} />
        </View>
        <Text style={styles.rule}>{selected.rule}</Text>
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
    row: {
      flexDirection: 'row-reverse',
      gap: spacing[2],
    },
    card: {
      flex: 1,
      alignItems: 'center',
      borderRadius: radii.lg,
      borderWidth: 2,
      borderColor: colors.border,
      backgroundColor: colors.background,
      paddingVertical: spacing[3],
      paddingHorizontal: spacing[1],
    },
    cardSelected: {
      borderColor: colors.accent,
      backgroundColor: colors.accentSoft,
      transform: [{ translateY: -3 }],
    },
    pressedOpacity: {
      opacity: 0.8,
    },
    form: {
      ...fontStyles.arabic.bold,
      color: colors.primary,
      fontSize: fontSize[36],
      lineHeight: arabicLineHeight(fontSize[36]),
    },
    urduName: {
      ...fontStyles.arabic.bold,
      color: colors.primary,
      fontSize: fontSize[16],
      lineHeight: arabicLineHeight(fontSize[16]),
      writingDirection: 'rtl',
    },
    arabicName: {
      ...fontStyles.arabic.regular,
      color: colors.mutedForeground,
      fontSize: fontSize[14],
      lineHeight: arabicLineHeight(fontSize[14]),
    },
    inspector: {
      borderRadius: radii.lg,
      backgroundColor: colors.accentSoft,
      borderRightWidth: 4,
      borderRightColor: colors.accent,
      padding: spacing[3],
      marginTop: spacing[2],
    },
    inspectorTop: {
      flexDirection: 'row-reverse',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: spacing[2],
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
    adjective: {
      ...fontStyles.arabic.bold,
      color: colors.primary,
      fontSize: fontSize[20],
      lineHeight: arabicLineHeight(fontSize[20]),
    },
    rule: {
      ...fontStyles.arabic.regular,
      color: colors.primary,
      fontSize: fontSize[14],
      lineHeight: arabicLineHeight(fontSize[14]),
      textAlign: 'right',
      writingDirection: 'rtl',
      marginTop: spacing[2],
    },
  });
