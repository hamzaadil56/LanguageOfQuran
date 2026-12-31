import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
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
import type { JourneyMap } from '../../models/journey/journeyMap';

interface CoursePathHeaderProps {
  model: JourneyMap;
}

export function CoursePathHeader({ model }: CoursePathHeaderProps) {
  const { styles } = useThemeStyles(createStyles);
  const insets = useSafeAreaInsets();
  const activeModule = model.activeModule;
  const progressWidth = activeModule
    ? `${Math.max(4, Math.round(activeModule.progress * 100))}%`
    : '4%';

  return (
    <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
      <View style={styles.topRow}>
        <View style={styles.identity}>
          <View style={styles.avatar}>
            <Text style={styles.avatarGlyph}>ق</Text>
          </View>
          <View style={styles.identityCopy}>
            <Text style={styles.brandName}>{model.pathway.title}</Text>
            <Text numberOfLines={1} style={styles.greeting}>
              {model.learner.greeting}
            </Text>
          </View>
        </View>

        <View style={styles.stats}>
          <View style={styles.xpPill}>
            <Text style={styles.xpStar}>✦</Text>
            <Text style={styles.xpText}>{model.learner.xpLabel}</Text>
          </View>
          <View style={styles.levelPill}>
            <Text style={styles.levelPillText}>{model.learner.levelLabel}</Text>
          </View>
        </View>
      </View>

      {activeModule && (
        <View style={styles.unitBanner} testID="module-banner">
          <View style={styles.unitIcon}>
            <Text style={styles.unitIconText}>{activeModule.symbol}</Text>
          </View>
          <View style={styles.unitCopy}>
            <Text style={styles.unitEyebrow}>
              {activeModule.moduleLabel} · {activeModule.region}
            </Text>
            <Text style={styles.unitTitle}>{activeModule.title}</Text>
            <View style={styles.unitMetaRow}>
              <Text style={styles.unitTagline}>{activeModule.tagline}</Text>
              <Text style={styles.unitProgressLabel}>
                {activeModule.progressLabel}
              </Text>
            </View>
            <View style={styles.progressTrack}>
              <View style={[styles.progressFill, { width: progressWidth }]} />
            </View>
          </View>
        </View>
      )}
    </View>
  );
}

const createStyles = ({ colors }: AppTheme) =>
  StyleSheet.create({
    header: {
      backgroundColor: colors.canvas,
      paddingHorizontal: spacing[4],
      paddingBottom: spacing[3],
    },
    topRow: {
      flexDirection: 'row-reverse',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: spacing[3],
    },
    identity: {
      flex: 1,
      flexDirection: 'row-reverse',
      alignItems: 'center',
      gap: spacing[2],
    },
    avatar: {
      width: 42,
      height: 42,
      borderRadius: radii.md,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.accent,
    },
    avatarGlyph: {
      ...fontStyles.arabic.bold,
      color: colors.onAccent,
      fontSize: fontSize[24],
      lineHeight: arabicLineHeight(fontSize[24]),
    },
    identityCopy: {
      flex: 1,
      alignItems: 'flex-end',
    },
    brandName: {
      ...fontStyles.arabic.bold,
      color: colors.onCanvas,
      fontSize: fontSize[16],
      lineHeight: arabicLineHeight(fontSize[16]),
      writingDirection: 'rtl',
    },
    greeting: {
      ...fontStyles.arabicLabel.regular,
      color: colors.onCanvasMuted,
      fontSize: fontSize[12],
      lineHeight: bodyLineHeight(fontSize[12]),
      writingDirection: 'rtl',
    },
    stats: {
      flexDirection: 'row-reverse',
      alignItems: 'center',
      gap: spacing[2],
    },
    xpPill: {
      flexDirection: 'row-reverse',
      alignItems: 'center',
      gap: spacing[1],
      borderRadius: radii.full,
      backgroundColor: colors.canvasSurface,
      borderWidth: 1,
      borderColor: colors.canvasBorder,
      paddingHorizontal: spacing[3],
      paddingVertical: spacing[2],
    },
    xpStar: {
      ...fontStyles.sans.bold,
      color: colors.accent,
      fontSize: fontSize[12],
      lineHeight: bodyLineHeight(fontSize[12]),
    },
    xpText: {
      ...fontStyles.sans.bold,
      color: colors.onCanvas,
      fontSize: fontSize[12],
      lineHeight: bodyLineHeight(fontSize[12]),
    },
    levelPill: {
      borderRadius: radii.full,
      backgroundColor: colors.canvasSurfaceStrong,
      borderWidth: 1,
      borderColor: colors.canvasBorder,
      paddingHorizontal: spacing[3],
      paddingVertical: spacing[2],
    },
    levelPillText: {
      ...fontStyles.arabicLabel.semibold,
      color: colors.onCanvas,
      fontSize: fontSize[12],
      lineHeight: bodyLineHeight(fontSize[12]),
      writingDirection: 'rtl',
    },
    unitBanner: {
      flexDirection: 'row-reverse',
      alignItems: 'flex-start',
      gap: spacing[3],
      borderRadius: radii.xl,
      backgroundColor: colors.accent,
      padding: spacing[4],
      marginTop: spacing[4],
    },
    unitIcon: {
      width: 48,
      height: 48,
      borderRadius: radii.md,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.primarySoftStrong,
      borderWidth: 1,
      borderColor: colors.primaryBorder,
    },
    unitIconText: {
      ...fontStyles.arabic.bold,
      color: colors.onAccent,
      fontSize: fontSize[28],
      lineHeight: arabicLineHeight(fontSize[28]),
    },
    unitCopy: {
      flex: 1,
      alignItems: 'flex-end',
    },
    unitEyebrow: {
      ...fontStyles.arabicLabel.bold,
      color: colors.onAccent,
      fontSize: fontSize[12],
      lineHeight: bodyLineHeight(fontSize[12]),
      writingDirection: 'rtl',
      opacity: 0.78,
    },
    unitTitle: {
      ...fontStyles.arabic.bold,
      color: colors.onAccent,
      fontSize: fontSize[24],
      lineHeight: arabicLineHeight(fontSize[24]),
      marginTop: spacing[1],
      textAlign: 'right',
      writingDirection: 'rtl',
    },
    unitMetaRow: {
      alignSelf: 'stretch',
      flexDirection: 'row-reverse',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: spacing[2],
      marginTop: spacing[2],
    },
    unitTagline: {
      ...fontStyles.arabicLabel.semibold,
      color: colors.onAccent,
      fontSize: fontSize[12],
      lineHeight: bodyLineHeight(fontSize[12]),
      writingDirection: 'rtl',
      opacity: 0.82,
    },
    unitProgressLabel: {
      ...fontStyles.arabicLabel.bold,
      color: colors.onAccent,
      fontSize: fontSize[12],
      lineHeight: bodyLineHeight(fontSize[12]),
      writingDirection: 'rtl',
    },
    progressTrack: {
      alignSelf: 'stretch',
      height: 6,
      borderRadius: radii.full,
      backgroundColor: colors.primarySoftStrong,
      overflow: 'hidden',
      marginTop: spacing[2],
    },
    progressFill: {
      alignSelf: 'flex-end',
      height: '100%',
      borderRadius: radii.full,
      backgroundColor: colors.onAccent,
    },
  });
