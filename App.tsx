import React from 'react';
import { StatusBar, StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useFonts } from 'expo-font';
import { AppNavigator } from './src/app/AppNavigator';
import { LOQ_FONT_ASSETS } from './src/shared/theme/fonts';
import {
  ThemeProvider,
  useThemeStyles,
} from './src/shared/theme/ThemeProvider';
import type { AppTheme } from './src/shared/theme/ThemeProvider';

function App() {
  return (
    <ThemeProvider>
      <SafeAreaProvider>
        <AppContent />
      </SafeAreaProvider>
    </ThemeProvider>
  );
}

function AppContent() {
  const [fontsLoaded, fontError] = useFonts(LOQ_FONT_ASSETS);
  const { styles } = useThemeStyles(createStyles);

  if (!fontsLoaded && !fontError) {
    return (
      <View style={styles.loading}>
        <StatusBar barStyle="light-content" />
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" />
      <AppNavigator />
    </View>
  );
}

const createStyles = ({ colors }: AppTheme) =>
  StyleSheet.create({
    loading: {
      flex: 1,
      backgroundColor: colors.brand,
    },
    root: {
      flex: 1,
      backgroundColor: colors.background,
    },
  });

export default App;
