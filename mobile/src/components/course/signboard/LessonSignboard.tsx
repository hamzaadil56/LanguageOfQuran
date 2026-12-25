import React, { useEffect, useId, useMemo, useRef } from 'react';
import {
  Animated,
  Easing,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Svg, {
  Circle,
  Defs,
  LinearGradient,
  Path,
  Pattern,
  Rect,
  Stop,
} from 'react-native-svg';
import { useReducedMotion } from '../../../shared/hooks/useReducedMotion';
import { fontStyles } from '../../../shared/theme/tokens';
import { LeftPillar, RightPillar } from './Pillar';
import { SignboardFrame } from './SignboardFrame';
import { StartButton } from './StartButton';
import {
  getSignboardMetrics,
  SIGNBOARD_COLORS,
  SIGNBOARD_GEOMETRY,
  type SignboardMetrics,
} from './signboardTheme';

export interface LessonSignboardProps {
  title: string;
  progressLabel: string;
  onStart?: () => void;
  startDisabled?: boolean;
  startLabel?: string;
  width?: number;
  testIDPrefix?: string;
  style?: StyleProp<ViewStyle>;
}

interface DecorativeDetailsProps {
  mirrored?: boolean;
  size: number;
  testID?: string;
  style?: StyleProp<ViewStyle>;
}

interface SignboardSurfaceProps {
  metrics: SignboardMetrics;
  testIDPrefix: string;
  children: React.ReactNode;
}

interface SignboardContentProps {
  metrics: SignboardMetrics;
  testIDPrefix: string;
  title: string;
  progressLabel: string;
  startLabel: string;
  onStart?: () => void;
  startDisabled: boolean;
}

interface MountBracketProps {
  testID?: string;
  style?: StyleProp<ViewStyle>;
}

/**
 * Corner girih motif: two overlapping squares form an eight-point star with a
 * small central boss and an L-shaped border. Right-hand motifs are mirrored.
 */
function DecorativeDetails({
  mirrored = false,
  size,
  testID,
  style,
}: DecorativeDetailsProps) {
  return (
    <View
      testID={testID}
      pointerEvents="none"
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[
        styles.ornament,
        { width: size, height: size },
        mirrored && styles.ornamentMirrored,
        style,
      ]}
    >
      <Svg width={size} height={size} viewBox="0 0 24 24">
        <Path
          d="M2.4 22 L2.4 8.4 Q2.4 2.4 8.4 2.4 L22 2.4"
          fill="none"
          stroke={SIGNBOARD_COLORS.softGold}
          strokeWidth="1.2"
          strokeLinecap="round"
        />
        <Rect
          x="6.2"
          y="6.2"
          width="11.6"
          height="11.6"
          rx="1"
          fill="none"
          stroke={SIGNBOARD_COLORS.softGold}
          strokeWidth="1.15"
        />
        <Path
          d="M12 4.1 L19.9 12 L12 19.9 L4.1 12 Z"
          fill="none"
          stroke={SIGNBOARD_COLORS.softGold}
          strokeWidth="1.15"
        />
        <Circle
          cx="12"
          cy="12"
          r="2.1"
          fill="none"
          stroke={SIGNBOARD_COLORS.softGold}
          strokeWidth="1"
        />
        <Circle cx="12" cy="12" r="0.9" fill={SIGNBOARD_COLORS.softGold} />
      </Svg>
    </View>
  );
}

/**
 * Parchment board surface with a subtle woven-paper texture, inner bevel
 * shading and soft-gold corner motifs.
 */
function SignboardSurface({
  metrics,
  testIDPrefix,
  children,
}: SignboardSurfaceProps) {
  const rawId = useId();
  const prefix = `surface-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const paper = `${prefix}-paper`;
  const light = `${prefix}-light`;
  const weave = `${prefix}-weave`;
  const { surfaceWidth, surfaceHeight } = metrics;

  return (
    <View testID={`${testIDPrefix}-surface`} style={styles.surface}>
      <Svg
        width={surfaceWidth}
        height={surfaceHeight}
        style={styles.surfaceArtwork}
        pointerEvents="none"
      >
        <Defs>
          <LinearGradient id={paper} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={SIGNBOARD_COLORS.parchmentLight} />
            <Stop offset="0.42" stopColor="#F9F0DF" />
            <Stop offset="0.76" stopColor="#F2E5CB" />
            <Stop offset="1" stopColor={SIGNBOARD_COLORS.parchmentShade} />
          </LinearGradient>
          <LinearGradient id={light} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor="#FFFFFF" stopOpacity="0.62" />
            <Stop offset="0.4" stopColor="#FFFFFF" stopOpacity="0.05" />
            <Stop offset="0.7" stopColor="#6B4A1C" stopOpacity="0" />
            <Stop offset="1" stopColor="#5B3D14" stopOpacity="0.2" />
          </LinearGradient>
          <Pattern
            id={weave}
            width="14"
            height="14"
            patternUnits="userSpaceOnUse"
          >
            <Path
              d="M0 3 H14 M0 10 H14 M4 0 V14 M10 0 V14"
              stroke="#7D633C"
              strokeWidth="0.5"
              opacity="0.07"
            />
            <Circle cx="7" cy="6.5" r="0.5" fill="#8A6E45" opacity="0.08" />
          </Pattern>
        </Defs>
        <Rect
          x="0"
          y="0"
          width={surfaceWidth}
          height={surfaceHeight}
          fill={`url(#${paper})`}
        />
        <Rect
          x="0"
          y="0"
          width={surfaceWidth}
          height={surfaceHeight}
          fill={`url(#${weave})`}
        />
        <Rect
          x="0"
          y="0"
          width={surfaceWidth}
          height={surfaceHeight}
          fill={`url(#${light})`}
        />
      </Svg>

      <View pointerEvents="none" style={styles.surfaceTopShadow} />
      <View pointerEvents="none" style={styles.surfaceLeftShadow} />
      <View pointerEvents="none" style={styles.surfaceBottomLight} />
      <View pointerEvents="none" style={styles.surfaceRightLight} />

      <DecorativeDetails
        testID={`${testIDPrefix}-ornament-left`}
        size={metrics.ornamentSize}
        style={{
          top: metrics.ornamentInset,
          left: metrics.ornamentInset,
        }}
      />
      <DecorativeDetails
        testID={`${testIDPrefix}-ornament-right`}
        mirrored
        size={metrics.ornamentSize}
        style={{
          top: metrics.ornamentInset,
          right: metrics.ornamentInset,
        }}
      />

      {children}
    </View>
  );
}

/**
 * Board copy: centered Urdu heading, progress at bottom-left, and the raised
 * golden start button at bottom-right.
 */
function SignboardContent({
  metrics,
  testIDPrefix,
  title,
  progressLabel,
  startLabel,
  onStart,
  startDisabled,
}: SignboardContentProps) {
  return (
    <View
      style={[
        styles.content,
        { paddingHorizontal: metrics.contentPaddingHorizontal },
      ]}
    >
      <Text
        testID={`${testIDPrefix}-title`}
        accessibilityRole="header"
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.8}
        maxFontSizeMultiplier={1.12}
        style={[
          styles.title,
          {
            fontSize: metrics.titleFontSize,
            lineHeight: metrics.titleLineHeight,
          },
        ]}
      >
        {title}
      </Text>

      <View style={[styles.bottomRow, { height: metrics.contentRowHeight }]}>
        <View style={styles.progressGroup}>
          <View pointerEvents="none" style={styles.progressGem} />
          <Text
            testID={`${testIDPrefix}-progress`}
            numberOfLines={1}
            maxFontSizeMultiplier={1.2}
            style={[styles.progress, { fontSize: metrics.progressFontSize }]}
          >
            {progressLabel}
          </Text>
        </View>

        <StartButton
          testID={`${testIDPrefix}-start`}
          labelTestID={`${testIDPrefix}-start-label`}
          label={startLabel}
          onPress={onStart}
          disabled={startDisabled}
          width={metrics.startButtonWidth}
          faceHeight={metrics.startButtonFaceHeight}
          rowHeight={metrics.startButtonRowHeight}
          accessibilityLabel={`${startLabel} — ${title}`}
        />
      </View>
    </View>
  );
}

/**
 * Dark navy clamp with two warm-gold rivets that binds the board frame to the
 * ivory pillar at the top and bottom mounting points.
 */
function MountBracket({ testID, style }: MountBracketProps) {
  const rawId = useId();
  const gradientId = `bracket-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const width = SIGNBOARD_GEOMETRY.bracketWidth;
  const height = SIGNBOARD_GEOMETRY.bracketHeight;

  return (
    <View
      testID={testID}
      pointerEvents="none"
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.bracket, { width, height }, style]}
    >
      <Svg width={width} height={height} viewBox="0 0 24 14">
        <Defs>
          <LinearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#2B426E" />
            <Stop offset="0.42" stopColor="#172A4B" />
            <Stop offset="1" stopColor="#0A152B" />
          </LinearGradient>
        </Defs>
        <Rect
          x="0.6"
          y="0.6"
          width="22.8"
          height="12.8"
          rx="3.4"
          fill={`url(#${gradientId})`}
          stroke="#08111F"
          strokeWidth="1.2"
        />
        <Rect
          x="2.4"
          y="1.6"
          width="19.2"
          height="1.2"
          rx="0.6"
          fill="#8BA0C4"
          opacity="0.55"
        />
        <Rect
          x="1.6"
          y="11.3"
          width="20.8"
          height="1.7"
          rx="0.85"
          fill="#000000"
          opacity="0.34"
        />
        <Circle cx="6" cy="7.2" r="2.15" fill="#08111F" />
        <Circle cx="6" cy="7.2" r="1.5" fill="#D5A64A" />
        <Circle cx="5.55" cy="6.7" r="0.5" fill="#FFF0BE" opacity="0.76" />
        <Circle cx="18" cy="7.2" r="2.15" fill="#08111F" />
        <Circle cx="18" cy="7.2" r="1.5" fill="#D5A64A" />
        <Circle cx="17.55" cy="6.7" r="0.5" fill="#FFF0BE" opacity="0.76" />
      </Svg>
    </View>
  );
}

function LessonSignboardComponent({
  title,
  progressLabel,
  onStart,
  startDisabled = false,
  startLabel = 'شروع',
  width,
  testIDPrefix = 'lesson-signboard',
  style,
}: LessonSignboardProps) {
  const { width: windowWidth } = useWindowDimensions();
  const reducedMotion = useReducedMotion();
  const entrance = useRef(new Animated.Value(0)).current;

  const fallbackWidth = Math.min(440, Math.max(300, windowWidth)) - 32;
  const metrics = useMemo(
    () => getSignboardMetrics(width ?? fallbackWidth),
    [fallbackWidth, width],
  );

  useEffect(() => {
    if (reducedMotion) {
      entrance.setValue(1);
      return;
    }
    const animation = Animated.timing(entrance, {
      toValue: 1,
      duration: 420,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [entrance, reducedMotion]);

  const startIsDisabled = startDisabled || !onStart;
  const translateY = entrance.interpolate({
    inputRange: [0, 1],
    outputRange: [8, 0],
  });

  const bracketLeft = metrics.boardLeft - SIGNBOARD_GEOMETRY.bracketInset;
  const bracketRight =
    metrics.sceneWidth - bracketLeft - SIGNBOARD_GEOMETRY.bracketWidth;
  const bracketTop = metrics.boardTop + SIGNBOARD_GEOMETRY.bracketVerticalInset;
  const bracketBottom =
    metrics.boardTop +
    metrics.boardHeight -
    SIGNBOARD_GEOMETRY.bracketVerticalInset -
    SIGNBOARD_GEOMETRY.bracketHeight;

  return (
    <Animated.View
      testID={testIDPrefix}
      style={[
        styles.scene,
        {
          width: metrics.sceneWidth,
          height: SIGNBOARD_GEOMETRY.sceneHeight,
          opacity: entrance,
          transform: [{ translateY }],
        },
        style,
      ]}
    >
      <LeftPillar
        testID={`${testIDPrefix}-pole-left`}
        style={styles.leftPillar}
      />
      <RightPillar
        testID={`${testIDPrefix}-pole-right`}
        style={[
          styles.rightPillar,
          { left: metrics.sceneWidth - SIGNBOARD_GEOMETRY.pillarWidth },
        ]}
      />

      {/* Dual-layer ambient shadow cast below and to the right of the board. */}
      <View
        pointerEvents="none"
        style={[
          styles.boardShadowSoft,
          {
            left: metrics.boardLeft + 1.5,
            top: metrics.boardTop + 4,
            width: metrics.boardWidth,
            height: metrics.boardHeight,
          },
        ]}
      />
      <View
        pointerEvents="none"
        style={[
          styles.boardShadow,
          {
            left: metrics.boardLeft + 4,
            top: metrics.boardTop + 8,
            width: metrics.boardWidth,
            height: metrics.boardHeight,
          },
        ]}
      />

      {/* Visible physical thickness behind the gold frame. */}
      <View
        pointerEvents="none"
        style={[
          styles.boardBackDeep,
          {
            left: metrics.boardLeft + 3.5,
            top: metrics.boardTop + 5,
            width: metrics.boardWidth,
            height: metrics.boardHeight,
          },
        ]}
      />
      <View
        pointerEvents="none"
        style={[
          styles.boardBackNear,
          {
            left: metrics.boardLeft + 1.5,
            top: metrics.boardTop + 2.5,
            width: metrics.boardWidth,
            height: metrics.boardHeight,
          },
        ]}
      />

      <View
        style={[
          styles.boardPlacement,
          { left: metrics.boardLeft, top: metrics.boardTop },
        ]}
      >
        <SignboardFrame
          testID={`${testIDPrefix}-board`}
          width={metrics.boardWidth}
          height={metrics.boardHeight}
        >
          <SignboardSurface metrics={metrics} testIDPrefix={testIDPrefix}>
            <SignboardContent
              metrics={metrics}
              testIDPrefix={testIDPrefix}
              title={title}
              progressLabel={progressLabel}
              startLabel={startLabel}
              onStart={onStart}
              startDisabled={startIsDisabled}
            />
          </SignboardSurface>
        </SignboardFrame>
      </View>

      <MountBracket
        testID={`${testIDPrefix}-bracket-left-top`}
        style={{ left: bracketLeft, top: bracketTop }}
      />
      <MountBracket
        testID={`${testIDPrefix}-bracket-left-bottom`}
        style={{ left: bracketLeft, top: bracketBottom }}
      />
      <MountBracket
        testID={`${testIDPrefix}-bracket-right-top`}
        style={{ left: bracketRight, top: bracketTop }}
      />
      <MountBracket
        testID={`${testIDPrefix}-bracket-right-bottom`}
        style={{ left: bracketRight, top: bracketBottom }}
      />
    </Animated.View>
  );
}

export const LessonSignboard = React.memo(LessonSignboardComponent);
LessonSignboard.displayName = 'LessonSignboard';

const styles = StyleSheet.create({
  scene: {
    position: 'relative',
    alignSelf: 'center',
  },
  leftPillar: {
    left: 0,
    zIndex: 1,
  },
  rightPillar: {
    zIndex: 1,
  },
  boardShadowSoft: {
    position: 'absolute',
    borderRadius: 16,
    backgroundColor: 'rgba(62, 45, 20, 0.1)',
    shadowColor: SIGNBOARD_COLORS.shadowWarm,
    shadowOffset: { width: 1, height: 4 },
    shadowOpacity: 0.22,
    shadowRadius: 6,
    zIndex: 2,
  },
  boardShadow: {
    position: 'absolute',
    borderRadius: 18,
    backgroundColor: 'rgba(56, 40, 17, 0.18)',
    shadowColor: SIGNBOARD_COLORS.shadowWarm,
    shadowOffset: { width: 3, height: 9 },
    shadowOpacity: 0.36,
    shadowRadius: 11,
    zIndex: 2,
  },
  boardBackDeep: {
    position: 'absolute',
    borderRadius: 13,
    backgroundColor: '#603A12',
    zIndex: 3,
  },
  boardBackNear: {
    position: 'absolute',
    borderRadius: 13,
    backgroundColor: '#9B661D',
    zIndex: 3,
  },
  boardPlacement: {
    position: 'absolute',
    zIndex: 20,
  },
  bracket: {
    position: 'absolute',
    zIndex: 30,
    shadowColor: '#1B130A',
    shadowOffset: { width: 2, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
    elevation: 8,
  },
  surface: {
    flex: 1,
    position: 'relative',
    overflow: 'hidden',
  },
  surfaceArtwork: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
  surfaceTopShadow: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 2,
    backgroundColor: 'rgba(90, 62, 24, 0.32)',
  },
  surfaceLeftShadow: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    width: 1.5,
    backgroundColor: 'rgba(90, 62, 24, 0.22)',
  },
  surfaceBottomLight: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 1.5,
    backgroundColor: 'rgba(255, 255, 255, 0.55)',
  },
  surfaceRightLight: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    right: 0,
    width: 1.5,
    backgroundColor: 'rgba(255, 255, 255, 0.4)',
  },
  ornament: {
    position: 'absolute',
    opacity: 0.6,
  },
  ornamentMirrored: {
    transform: [{ scaleX: -1 }],
  },
  content: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    paddingTop: 3,
    paddingBottom: 4,
    justifyContent: 'space-between',
  },
  title: {
    ...fontStyles.arabic.bold,
    alignSelf: 'stretch',
    color: SIGNBOARD_COLORS.navy,
    textAlign: 'center',
    writingDirection: 'rtl',
    textShadowColor: 'rgba(255, 255, 255, 0.72)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 0.5,
  },
  bottomRow: {
    direction: 'ltr',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  progressGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 1,
    gap: 6,
  },
  progressGem: {
    width: 5,
    height: 5,
    borderRadius: 0.5,
    backgroundColor: '#B88732',
    transform: [{ rotate: '45deg' }],
    opacity: 0.9,
  },
  progress: {
    ...fontStyles.arabicLabel.bold,
    color: SIGNBOARD_COLORS.brown,
    writingDirection: 'rtl',
    textAlign: 'left',
    includeFontPadding: false,
  },
});
