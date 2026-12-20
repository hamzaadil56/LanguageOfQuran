import rawTokens from '../../tokens.json';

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

export const colors = {
  primary: brand.primary.DEFAULT,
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
} as const;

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

export const shadows = {
  sm: {
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 1,
  },
  md: {
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 3,
  },
} as const;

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
