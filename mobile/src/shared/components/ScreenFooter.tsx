import React from 'react';
import { StyleSheet, View, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { spacing } from '../theme/tokens';
import { useThemeStyles, type AppTheme } from '../theme/ThemeProvider';

interface ScreenFooterProps {
  children: React.ReactNode;
  overlay?: boolean;
  style?: ViewStyle;
  testID?: string;
}

export function ScreenFooter({
  children,
  overlay = false,
  style,
  testID,
}: ScreenFooterProps) {
  const insets = useSafeAreaInsets();
  const { styles } = useThemeStyles(createStyles);

  return (
    <View
      testID={testID}
      style={[
        styles.screenFooter,
        overlay && styles.overlayFooter,
        { paddingBottom: Math.max(insets.bottom, 12) },
        style,
      ]}
    >
      {children}
    </View>
  );
}

const createStyles = ({ colors }: AppTheme) =>
  StyleSheet.create({
    screenFooter: {
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: colors.border,
      backgroundColor: colors.background,
      paddingHorizontal: spacing[4],
      paddingTop: spacing[3],
    },
    overlayFooter: {
      position: 'absolute',
      left: 0,
      right: 0,
      bottom: 0,
    },
  });
