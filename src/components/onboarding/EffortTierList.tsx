import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { EffortTier } from '../../models/onboarding';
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

interface EffortTierListProps {
  tiers: EffortTier[];
  activeTierId?: string;
}

export function EffortTierList({ tiers, activeTierId }: EffortTierListProps) {
  const { styles } = useThemeStyles(createStyles);

  return (
    <View style={styles.list}>
      {tiers.map(item => {
        const active = activeTierId === item.id;
        return (
          <View key={item.id} style={[styles.row, active && styles.rowActive]}>
            <View style={[styles.dot, active && styles.dotActive]} />
            <View style={styles.copy}>
              <View style={styles.titleRow}>
                <Text style={styles.title}>{item.title}</Text>
                <Text style={[styles.label, active && styles.labelActive]}>
                  {item.label}
                </Text>
              </View>
              <Text style={styles.body}>{item.body}</Text>
            </View>
          </View>
        );
      })}
    </View>
  );
}

const createStyles = ({ colors }: AppTheme) =>
  StyleSheet.create({
    list: {
      gap: spacing[3],
    },
    row: {
      flexDirection: 'row-reverse',
      alignItems: 'flex-start',
      gap: spacing[3],
      borderRadius: radii.lg,
      borderWidth: 1.5,
      borderColor: colors.border,
      backgroundColor: colors.background,
      padding: spacing[4],
    },
    rowActive: {
      borderColor: colors.accentBorder,
      backgroundColor: colors.accentSoft,
    },
    dot: {
      width: 12,
      height: 12,
      borderRadius: radii.full,
      backgroundColor: colors.border,
      marginTop: 6,
    },
    dotActive: {
      backgroundColor: colors.accent,
    },
    copy: {
      flex: 1,
      alignItems: 'flex-end',
    },
    titleRow: {
      flexDirection: 'row-reverse',
      alignItems: 'center',
      justifyContent: 'space-between',
      alignSelf: 'stretch',
      gap: spacing[2],
    },
    title: {
      ...fontStyles.arabic.bold,
      color: colors.primary,
      fontSize: fontSize[16],
      lineHeight: arabicLineHeight(fontSize[16]),
      writingDirection: 'rtl',
      flexShrink: 1,
    },
    label: {
      ...fontStyles.arabicLabel.bold,
      color: colors.neutral500,
      fontSize: fontSize[12],
      lineHeight: bodyLineHeight(fontSize[12]),
      writingDirection: 'rtl',
    },
    labelActive: {
      color: colors.accent,
    },
    body: {
      ...fontStyles.arabic.regular,
      color: colors.neutral700,
      fontSize: fontSize[13],
      lineHeight: arabicLineHeight(fontSize[13]),
      textAlign: 'right',
      writingDirection: 'rtl',
      marginTop: spacing[1],
    },
  });
