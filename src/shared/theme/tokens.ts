import rawTokens from '../../../tokens.json';

export const tokens = rawTokens;

function px(value: string): number {
  return Number.parseFloat(value);
}

function alpha(hex: string, opacity: number): string {
  const normalized = hex.replace('#', '');
  const expanded =
    normalized.length === 3
      ? normalized
          .split('')
          .map(character => `${character}${character}`)
          .join('')
      : normalized;
  const red = Number.parseInt(expanded.slice(0, 2), 16);
  const green = Number.parseInt(expanded.slice(2, 4), 16);
  const blue = Number.parseInt(expanded.slice(4, 6), 16);
  return `rgba(${red}, ${green}, ${blue}, ${opacity})`;
}

const brand = tokens.colors;

export type ThemeMode = 'light' | 'dark';

export interface ThemeColors {
  primary: string;
  brand: string;
  onPrimary: string;
  accent: string;
  onAccent: string;
  background: string;
  foreground: string;
  muted: string;
  mutedForeground: string;
  border: string;
  ring: string;
  neutral500: string;
  neutral700: string;
  black: string;
  onPrimaryMuted: string;
  onPrimarySubtle: string;
  onPrimaryBorder: string;
  primarySoft: string;
  primarySoftStrong: string;
  primaryBorder: string;
  accentSoft: string;
  accentSoftStrong: string;
  accentBorder: string;
  neutralSurface: string;
  neutralSurfaceStrong: string;
  progressTrackOnPrimary: string;
  correct: string;
  correctSoft: string;
  correctBorder: string;
  wrong: string;
  wrongSoft: string;
  wrongBorder: string;
  canvas: string;
  canvasAlt: string;
  canvasSurface: string;
  canvasSurfaceStrong: string;
  onCanvas: string;
  onCanvasMuted: string;
  canvasBorder: string;
  canvasShadow: string;
  nodeCompletedFace: string;
  nodeCompletedSide: string;
  nodeCompletedGlyph: string;
  nodeActiveFace: string;
  nodeActiveSide: string;
  nodeActiveGlyph: string;
  nodeLockedFace: string;
  nodeLockedSide: string;
  nodeLockedGlyph: string;
  nodeHighlight: string;
  nodeShadow: string;
  nodeSheen: string;
  connectorCompleted: string;
  connectorLocked: string;
}

export const lightColors: ThemeColors = {
  primary: brand.primary.DEFAULT,
  brand: brand.primary.DEFAULT,
  onPrimary: brand.primary.foreground,
  accent: brand.accent.DEFAULT,
  onAccent: brand.accent.foreground,
  background: brand.background,
  foreground: brand.foreground,
  muted: brand.muted.DEFAULT,
  mutedForeground: brand.muted.foreground,
  border: brand.border,
  ring: brand.ring,
  neutral500: brand.neutral['500'],
  neutral700: brand.neutral['700'],
  black: brand.black,
  onPrimaryMuted: alpha(brand.primary.foreground, 0.72),
  onPrimarySubtle: alpha(brand.primary.foreground, 0.12),
  onPrimaryBorder: alpha(brand.primary.foreground, 0.22),
  primarySoft: alpha(brand.primary.DEFAULT, 0.06),
  primarySoftStrong: alpha(brand.primary.DEFAULT, 0.12),
  primaryBorder: alpha(brand.primary.DEFAULT, 0.24),
  accentSoft: alpha(brand.accent.DEFAULT, 0.12),
  accentSoftStrong: alpha(brand.accent.DEFAULT, 0.22),
  accentBorder: alpha(brand.accent.DEFAULT, 0.48),
  neutralSurface: alpha(brand.muted.DEFAULT, 0.38),
  neutralSurfaceStrong: alpha(brand.muted.DEFAULT, 0.68),
  progressTrackOnPrimary: alpha(brand.muted.DEFAULT, 0.26),
  correct: brand.primary.DEFAULT,
  correctSoft: alpha(brand.primary.DEFAULT, 0.06),
  correctBorder: alpha(brand.primary.DEFAULT, 0.24),
  wrong: brand.neutral['700'],
  wrongSoft: alpha(brand.muted.DEFAULT, 0.5),
  wrongBorder: alpha(brand.neutral['700'], 0.28),
  canvas: '#F7F4EC',
  canvasAlt: '#EFE9DB',
  canvasSurface: '#FFFFFF',
  canvasSurfaceStrong: '#F2EDE1',
  onCanvas: '#14213D',
  onCanvasMuted: '#667085',
  canvasBorder: '#D9D4C7',
  canvasShadow: '#6D5B3C',
  nodeCompletedFace: '#78CA3D',
  nodeCompletedSide: '#60A12F',
  nodeCompletedGlyph: '#FFFFFF',
  nodeActiveFace: '#53AEF0',
  nodeActiveSide: '#428BC1',
  nodeActiveGlyph: '#FFFFFF',
  nodeLockedFace: '#D8D3C9',
  nodeLockedSide: '#B6B0A5',
  nodeLockedGlyph: '#77736B',
  nodeHighlight: alpha('#FFFFFF', 0.58),
  nodeShadow: alpha('#14213D', 0.24),
  nodeSheen: alpha('#FFFFFF', 0.14),
  connectorCompleted: '#67B836',
  connectorLocked: '#B9B2A4',
};

export const darkColors: ThemeColors = {
  primary: '#F5F7FB',
  brand: '#14213D',
  onPrimary: '#FFFFFF',
  accent: '#FCA311',
  onAccent: '#14213D',
  background: '#091221',
  foreground: '#F5F7FB',
  muted: '#2B3850',
  mutedForeground: '#9CA9BE',
  border: '#2A3850',
  ring: '#FCA311',
  neutral500: '#A4B0C4',
  neutral700: '#D2DAE7',
  black: '#000000',
  onPrimaryMuted: alpha('#FFFFFF', 0.72),
  onPrimarySubtle: alpha('#FFFFFF', 0.12),
  onPrimaryBorder: alpha('#FFFFFF', 0.22),
  primarySoft: alpha('#F5F7FB', 0.08),
  primarySoftStrong: alpha('#F5F7FB', 0.14),
  primaryBorder: alpha('#F5F7FB', 0.26),
  accentSoft: alpha('#FCA311', 0.14),
  accentSoftStrong: alpha('#FCA311', 0.24),
  accentBorder: alpha('#FCA311', 0.52),
  neutralSurface: '#111D32',
  neutralSurfaceStrong: '#18263F',
  progressTrackOnPrimary: alpha('#FFFFFF', 0.18),
  correct: '#71D89A',
  correctSoft: alpha('#71D89A', 0.14),
  correctBorder: alpha('#71D89A', 0.38),
  wrong: '#F0B4A6',
  wrongSoft: alpha('#F0B4A6', 0.14),
  wrongBorder: alpha('#F0B4A6', 0.38),
  canvas: '#081425',
  canvasAlt: '#0D1B31',
  canvasSurface: '#13223C',
  canvasSurfaceStrong: '#1A2C49',
  onCanvas: '#F6F8FC',
  onCanvasMuted: '#9BAAC1',
  canvasBorder: '#263852',
  canvasShadow: '#020712',
  nodeCompletedFace: '#78CA3D',
  nodeCompletedSide: '#60A12F',
  nodeCompletedGlyph: '#FFFFFF',
  nodeActiveFace: '#53AEF0',
  nodeActiveSide: '#428BC1',
  nodeActiveGlyph: '#FFFFFF',
  nodeLockedFace: '#2B3942',
  nodeLockedSide: '#19242B',
  nodeLockedGlyph: '#607680',
  nodeHighlight: alpha('#FFFFFF', 0.42),
  nodeShadow: '#01050D',
  nodeSheen: alpha('#FFFFFF', 0.1),
  connectorCompleted: '#62B440',
  connectorLocked: '#52657F',
};

// Backward-compatible semantic palette for pure helpers and model tests.
export const colors = lightColors;

export const fontSize = {
  12: px(tokens.typography.fontSize['12']),
  13: px(tokens.typography.fontSize['13']),
  14: px(tokens.typography.fontSize['14']),
  15: px(tokens.typography.fontSize['15']),
  16: px(tokens.typography.fontSize['16']),
  18: px(tokens.typography.fontSize['18']),
  20: px(tokens.typography.fontSize['20']),
  22: px(tokens.typography.fontSize['22']),
  24: px(tokens.typography.fontSize['24']),
  26: px(tokens.typography.fontSize['26']),
  28: px(tokens.typography.fontSize['28']),
  32: px(tokens.typography.fontSize['32']),
  36: px(tokens.typography.fontSize['36']),
} as const;

export const spacing = {
  1: px(tokens.spacing['1']),
  2: px(tokens.spacing['2']),
  3: px(tokens.spacing['3']),
  4: px(tokens.spacing['4']),
  5: px(tokens.spacing['5']),
  6: px(tokens.spacing['6']),
  8: px(tokens.spacing['8']),
  10: px(tokens.spacing['10']),
  12: px(tokens.spacing['12']),
} as const;

export const radii = {
  sm: px(tokens.rounded.sm),
  md: px(tokens.rounded.DEFAULT),
  lg: px(tokens.rounded.lg),
  xl: px(tokens.rounded.xl),
  full: px(tokens.rounded.full),
} as const;

export interface ThemeShadows {
  sm: {
    shadowColor: string;
    shadowOffset: { width: number; height: number };
    shadowOpacity: number;
    shadowRadius: number;
    elevation: number;
  };
  md: {
    shadowColor: string;
    shadowOffset: { width: number; height: number };
    shadowOpacity: number;
    shadowRadius: number;
    elevation: number;
  };
}

export function createShadows(mode: ThemeMode): ThemeShadows {
  if (mode === 'dark') {
    return {
      sm: {
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.28,
        shadowRadius: 4,
        elevation: 2,
      },
      md: {
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.4,
        shadowRadius: 14,
        elevation: 4,
      },
    };
  }

  return {
    sm: {
      shadowColor: lightColors.brand,
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.08,
      shadowRadius: 3,
      elevation: 1,
    },
    md: {
      shadowColor: lightColors.brand,
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.12,
      shadowRadius: 12,
      elevation: 3,
    },
  };
}

export const shadows = createShadows('light');

export const bodyLineHeight = (size: number) =>
  Math.round(size * Number.parseFloat(tokens.typography.lineHeight.body));

export const arabicLineHeight = (size: number) =>
  Math.round(size * Number.parseFloat(tokens.typography.lineHeight.arabic));

export const fontFamilies = {
  sansRegular: 'Inter_400Regular',
  sansSemibold: 'Inter_600SemiBold',
  sansBold: 'Inter_700Bold',
  arabicRegular: 'NotoNaskhArabic_400Regular',
  arabicSemibold: 'NotoNaskhArabic_600SemiBold',
  arabicBold: 'NotoNaskhArabic_700Bold',
  arabicLabelRegular: 'NotoSansArabic_400Regular',
  arabicLabelSemibold: 'NotoSansArabic_600SemiBold',
  arabicLabelBold: 'NotoSansArabic_700Bold',
} as const;

export const fontStyles = {
  sans: {
    regular: { fontFamily: fontFamilies.sansRegular },
    semibold: { fontFamily: fontFamilies.sansSemibold },
    bold: { fontFamily: fontFamilies.sansBold },
  },
  arabic: {
    regular: { fontFamily: fontFamilies.arabicRegular },
    semibold: { fontFamily: fontFamilies.arabicSemibold },
    bold: { fontFamily: fontFamilies.arabicBold },
  },
  arabicLabel: {
    regular: { fontFamily: fontFamilies.arabicLabelRegular },
    semibold: { fontFamily: fontFamilies.arabicLabelSemibold },
    bold: { fontFamily: fontFamilies.arabicLabelBold },
  },
} as const;
