import React, { useState } from 'react';
import { StatusBar, StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useFonts } from 'expo-font';
import { LOQ_FONT_ASSETS } from './src/design/fonts';
import { colors } from './src/design/tokens';
import { MissionGame } from './src/experience/MissionGame';
import { OnboardingFlow } from './src/onboarding/OnboardingFlow';

function App() {
  const [fontsLoaded, fontError] = useFonts(LOQ_FONT_ASSETS);
  const [onboarded, setOnboarded] = useState(false);

  if (!fontsLoaded && !fontError) {
    return (
      <View style={styles.loading}>
        <StatusBar barStyle="light-content" />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <View style={styles.root}>
        <StatusBar barStyle="light-content" />
        {onboarded ? (
          <MissionGame />
        ) : (
          <OnboardingFlow onComplete={() => setOnboarded(true)} />
        )}
      </View>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    backgroundColor: colors.primary,
  },
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
});

export default App;
