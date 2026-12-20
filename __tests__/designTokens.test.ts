import rawTokens from '../tokens.json';
import { colors, fontFamilies, radii, spacing } from '../src/design/tokens';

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
});
