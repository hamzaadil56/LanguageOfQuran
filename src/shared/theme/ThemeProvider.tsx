import React, { createContext, useContext, useMemo } from 'react';
import { useColorScheme } from 'react-native';
import {
  createShadows,
  darkColors,
  lightColors,
  type ThemeColors,
  type ThemeMode,
  type ThemeShadows,
} from './tokens';

export interface AppTheme {
  mode: ThemeMode;
  isDark: boolean;
  colors: ThemeColors;
  shadows: ThemeShadows;
}

const ThemeContext = createContext<AppTheme>({
  mode: 'light',
  isDark: false,
  colors: lightColors,
  shadows: createShadows('light'),
});

interface ThemeProviderProps {
  children: React.ReactNode;
}

export function ThemeProvider({ children }: ThemeProviderProps) {
  const systemScheme = useColorScheme();
  const mode: ThemeMode = systemScheme === 'dark' ? 'dark' : 'light';

  const theme = useMemo<AppTheme>(
    () => ({
      mode,
      isDark: mode === 'dark',
      colors: mode === 'dark' ? darkColors : lightColors,
      shadows: createShadows(mode),
    }),
    [mode],
  );

  return (
    <ThemeContext.Provider value={theme}>{children}</ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}

export function useThemeStyles<T>(createStyles: (theme: AppTheme) => T): {
  theme: AppTheme;
  colors: ThemeColors;
  styles: T;
} {
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [createStyles, theme]);

  return {
    theme,
    colors: theme.colors,
    styles,
  };
}
