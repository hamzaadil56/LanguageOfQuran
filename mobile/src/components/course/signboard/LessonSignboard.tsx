import React, { useId } from 'react';
import {
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import {
  arabicLineHeight,
  fontStyles,
  fontSize,
  radii,
  spacing,
} from '../../../shared/theme/tokens';
import {
  useThemeStyles,
  type AppTheme,
} from '../../../shared/theme/ThemeProvider';

interface LessonSignboardProps {
  title: string;
  width?: number;
  testIDPrefix?: string;
  style?: StyleProp<ViewStyle>;
}

const BANNER_MIN_HEIGHT = 66;
const ROD_WIDTH = 16;
const ROD_HEIGHT = 44;
const ROD_COLLAR_HEIGHT = 10;

function sanitizeId(value: string) {
  return value.replace(/[^a-zA-Z0-9_-]/g, '');
}

function Rod({
  side,
  testIDPrefix,
}: {
  side: 'left' | 'right';
  testIDPrefix: string;
}) {
  const { colors, styles } = useThemeStyles(createStyles);
  const rawId = useId();
  const gradientId = `rod-${side}-${sanitizeId(rawId)}`;
  const prefix = `${testIDPrefix}-rod-${side}`;

  return (
    <View
      testID={prefix}
      pointerEvents="none"
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={styles.rod}
    >
      <View testID={`${prefix}-body`} style={styles.rodBody}>
        <Svg width="100%" height="100%" style={StyleSheet.absoluteFill}>
          <Defs>
            <LinearGradient id={gradientId} x1="0" y1="0" x2="1" y2="0">
              <Stop offset="0" stopColor={colors.canvasShadow} />
              <Stop offset="0.5" stopColor={colors.canvasAlt} />
              <Stop offset="1" stopColor={colors.canvasShadow} />
            </LinearGradient>
          </Defs>
          <Rect
            x="0"
            y="0"
            width="100%"
            height="100%"
            fill={`url(#${gradientId})`}
          />
        </Svg>
      </View>
      <View testID={`${prefix}-highlight`} style={styles.rodHighlight} />
      <View testID={`${prefix}-shade`} style={styles.rodShade} />
      <View testID={`${prefix}-collar`} style={styles.rodCollar} />
      <View testID={`${prefix}-shadow`} style={styles.rodShadow} />
    </View>
  );
}

export function LessonSignboard({
  title,
  width,
  testIDPrefix = 'lesson-signboard',
  style,
}: LessonSignboardProps) {
  const { colors, styles } = useThemeStyles(createStyles);
  const { width: windowWidth } = useWindowDimensions();
  const rawId = useId();
  const gradientId = `banner-${sanitizeId(rawId)}`;
  const resolvedWidth =
    width ?? Math.min(440, Math.max(300, windowWidth)) - spacing[4] * 2;

  return (
    <View
      testID={testIDPrefix}
      style={[styles.signboard, { width: resolvedWidth }, style]}
    >
      <View style={styles.bannerStage}>
        <View
          testID={`${testIDPrefix}-banner-depth`}
          pointerEvents="none"
          style={styles.bannerDepth}
        />
        <View testID={`${testIDPrefix}-banner`} style={styles.banner}>
          <View
            testID={`${testIDPrefix}-banner-background`}
            pointerEvents="none"
            style={StyleSheet.absoluteFill}
          >
            <Svg width="100%" height="100%">
              <Defs>
                <LinearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                  <Stop offset="0" stopColor={colors.canvasSurface} />
                  <Stop offset="0.5" stopColor={colors.canvasAlt} />
                  <Stop offset="1" stopColor={colors.canvasSurfaceStrong} />
                </LinearGradient>
              </Defs>
              <Rect
                x="0"
                y="0"
                width="100%"
                height="100%"
                fill={`url(#${gradientId})`}
              />
            </Svg>
          </View>
          <View
            testID={`${testIDPrefix}-banner-highlight`}
            pointerEvents="none"
            style={styles.bannerHighlight}
          />
          <View
            testID={`${testIDPrefix}-banner-shade`}
            pointerEvents="none"
            style={styles.bannerShade}
          />
          <Text
            testID={`${testIDPrefix}-title`}
            accessibilityRole="header"
            style={styles.title}
          >
            {title}
          </Text>
        </View>
      </View>
      <View style={styles.rodRow}>
        <Rod side="left" testIDPrefix={testIDPrefix} />
        <Rod side="right" testIDPrefix={testIDPrefix} />
      </View>
    </View>
  );
}

const createStyles = ({ colors }: AppTheme) =>
  StyleSheet.create({
    signboard: {
      alignSelf: 'center',
    },
    bannerStage: {
      position: 'relative',
      zIndex: 10,
    },
    bannerDepth: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      borderRadius: radii.lg,
      backgroundColor: colors.canvasShadow,
      transform: [{ translateX: 4 }, { translateY: 6 }],
      shadowColor: colors.canvasShadow,
      shadowOffset: { width: 0, height: 10 },
      shadowOpacity: 0.45,
      shadowRadius: 12,
      elevation: 6,
    },
    banner: {
      minHeight: BANNER_MIN_HEIGHT,
      alignItems: 'center',
      justifyContent: 'center',
      overflow: 'hidden',
      borderRadius: radii.lg,
      borderWidth: 2,
      borderColor: colors.onCanvas,
      backgroundColor: colors.canvasSurface,
      paddingHorizontal: spacing[4],
      paddingVertical: spacing[2],
    },
    bannerHighlight: {
      position: 'absolute',
      top: spacing[1],
      left: spacing[2],
      right: spacing[2],
      height: spacing[1],
      borderRadius: radii.full,
      backgroundColor: colors.onPrimary,
      opacity: 0.7,
    },
    bannerShade: {
      position: 'absolute',
      bottom: spacing[1],
      left: spacing[2],
      right: spacing[2],
      height: 6,
      borderRadius: radii.full,
      backgroundColor: colors.canvasShadow,
      opacity: 0.2,
    },
    title: {
      ...fontStyles.arabic.bold,
      color: colors.onCanvas,
      fontSize: fontSize[22],
      lineHeight: arabicLineHeight(fontSize[22]),
      textAlign: 'center',
      writingDirection: 'rtl',
      textShadowColor: colors.canvasSurface,
      textShadowOffset: { width: 0, height: 1 },
      textShadowRadius: 1,
    },
    rodRow: {
      zIndex: 0,
      flexDirection: 'row',
      justifyContent: 'space-between',
      paddingHorizontal: spacing[5],
    },
    rod: {
      position: 'relative',
      width: ROD_WIDTH,
      height: ROD_HEIGHT,
      shadowColor: colors.canvasShadow,
      shadowOffset: { width: 4, height: 6 },
      shadowOpacity: 0.35,
      shadowRadius: 6,
      elevation: 3,
    },
    rodBody: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      overflow: 'hidden',
      borderWidth: 2,
      borderTopWidth: 0,
      borderColor: colors.onCanvas,
      borderBottomLeftRadius: 6,
      borderBottomRightRadius: 6,
      backgroundColor: colors.canvasAlt,
    },
    rodHighlight: {
      position: 'absolute',
      left: 3,
      top: spacing[1],
      bottom: spacing[1],
      width: 2,
      borderRadius: radii.full,
      backgroundColor: colors.onPrimary,
      opacity: 0.7,
    },
    rodShade: {
      position: 'absolute',
      right: 3,
      top: spacing[1],
      bottom: spacing[1],
      width: 2,
      borderRadius: radii.full,
      backgroundColor: colors.canvasShadow,
      opacity: 0.4,
    },
    rodCollar: {
      position: 'absolute',
      left: -3,
      right: -3,
      top: 5,
      zIndex: 10,
      height: ROD_COLLAR_HEIGHT,
      borderRadius: 2,
      borderWidth: 2,
      borderColor: colors.onCanvas,
      backgroundColor: colors.accent,
      shadowColor: colors.canvasShadow,
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.5,
      shadowRadius: 1,
      elevation: 2,
    },
    rodShadow: {
      position: 'absolute',
      bottom: -3,
      left: '50%',
      marginLeft: -11,
      width: 22,
      height: 5,
      borderRadius: radii.full,
      backgroundColor: colors.canvasShadow,
      opacity: 0.3,
    },
  });
