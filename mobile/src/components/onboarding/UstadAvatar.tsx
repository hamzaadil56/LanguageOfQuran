import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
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

export function UstadAvatar() {
  const { styles } = useThemeStyles(createStyles);

  return (
    <View style={styles.halo}>
      <View style={styles.avatar}>
        <View style={styles.inner}>
          <Text style={styles.glyph}>ع</Text>
        </View>
      </View>
      <View style={styles.badge}>
        <Text style={styles.badgeText}>استاد</Text>
      </View>
    </View>
  );
}

const createStyles = ({ colors, shadows }: AppTheme) =>
  StyleSheet.create({
    halo: {
      alignItems: 'center',
      marginBottom: spacing[6],
    },
    avatar: {
      width: 132,
      height: 132,
      borderRadius: radii.full,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.accentSoft,
    },
    inner: {
      width: 104,
      height: 104,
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
      color: colors.accent,
      fontSize: fontSize[36],
      lineHeight: arabicLineHeight(fontSize[36]),
    },
    badge: {
      position: 'absolute',
      bottom: -4,
      backgroundColor: colors.accent,
      borderRadius: radii.full,
      borderWidth: 3,
      borderColor: colors.background,
      paddingHorizontal: spacing[3],
      paddingVertical: 2,
    },
    badgeText: {
      ...fontStyles.arabicLabel.bold,
      color: colors.onAccent,
      fontSize: fontSize[12],
      lineHeight: bodyLineHeight(fontSize[12]),
      writingDirection: 'rtl',
    },
  });
