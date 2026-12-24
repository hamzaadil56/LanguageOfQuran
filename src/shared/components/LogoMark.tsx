import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { fontStyles } from '../theme/tokens';
import { useThemeStyles, type AppTheme } from '../theme/ThemeProvider';

interface LogoMarkProps {
  size?: number;
}

export function LogoMark({ size = 76 }: LogoMarkProps) {
  const { styles } = useThemeStyles(createStyles);

  return (
    <View
      style={[
        styles.logoMark,
        { width: size, height: size, borderRadius: size * 0.3 },
      ]}
    >
      <Text style={[styles.logoGlyph, { fontSize: size * 0.52 }]}>ق</Text>
    </View>
  );
}

const createStyles = ({ colors, shadows }: AppTheme) =>
  StyleSheet.create({
    logoMark: {
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.accent,
      ...shadows.md,
    },
    logoGlyph: {
      ...fontStyles.arabic.bold,
      color: colors.onAccent,
    },
  });
