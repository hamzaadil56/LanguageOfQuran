import rawTokens from '../tokens.json';
import {
  colors,
  darkColors,
  fontFamilies,
  lightColors,
  radii,
  spacing,
} from '../src/shared/theme/tokens';

describe('LOQ design tokens', () => {
  test('exposes the supplied Prussian Blue and Orange palette', () => {
    expect(colors.primary).toBe(rawTokens.colors.primary.DEFAULT);
    expect(colors.accent).toBe(rawTokens.colors.accent.DEFAULT);
    expect(colors.onAccent).toBe(rawTokens.colors.accent.foreground);
    expect(colors.background).toBe(rawTokens.colors.background);
  });

  test('uses the supplied spacing, radius, and typography scales', () => {
    expect(spacing[4]).toBe(16);
    expect(radii.xl).toBe(24);
    expect(fontFamilies.sansBold).toBe('Inter_700Bold');
    expect(fontFamilies.arabicBold).toBe('NotoNaskhArabic_700Bold');
    expect(fontFamilies.arabicLabelSemibold).toBe('NotoSansArabic_600SemiBold');
  });

  test('provides distinct adaptive palettes for light and dark modes', () => {
    expect(lightColors.canvas).not.toBe(darkColors.canvas);
    expect(lightColors.onCanvas).not.toBe(darkColors.onCanvas);
    expect(darkColors.background).not.toBe(lightColors.background);
    expect(colors).toBe(lightColors);
  });
});
