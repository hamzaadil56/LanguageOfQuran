import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Easing,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';
import {
  arabicLineHeight,
  bodyLineHeight,
  fontStyles,
  fontSize,
  radii,
} from '../../shared/theme/tokens';
import {
  useThemeStyles,
  type AppTheme,
} from '../../shared/theme/ThemeProvider';

export type LevelNodeStatus = 'completed' | 'active' | 'locked';

interface LevelNodeProps {
  status: LevelNodeStatus;
  icon: string;
  size?: number;
  onPress?: () => void;
  disabled?: boolean;
  progress?: number;
  testID?: string;
  accessibilityLabel?: string;
  accessibilityValue?: { text: string };
  selected?: boolean;
}

const DEFAULT_SIZE = 68;
const ARC_SEGMENTS = 8;
const ARC_GAP_DEGREES = 12;

function polarPoint(center: number, radius: number, angleDegrees: number) {
  const angle = ((angleDegrees - 90) * Math.PI) / 180;
  return {
    x: center + radius * Math.cos(angle),
    y: center + radius * Math.sin(angle),
  };
}

function describeArc(
  center: number,
  radius: number,
  startDegrees: number,
  endDegrees: number,
) {
  const start = polarPoint(center, radius, startDegrees);
  const end = polarPoint(center, radius, endDegrees);
  const sweep = endDegrees - startDegrees;
  const largeArc = sweep > 180 ? 1 : 0;

  return `M ${start.x} ${start.y} A ${radius} ${radius} 0 ${largeArc} 1 ${end.x} ${end.y}`;
}

function ProgressArcs({
  canvasSize,
  radius,
  progress,
  rotation,
  color,
  mutedColor,
}: {
  canvasSize: number;
  radius: number;
  progress?: number;
  rotation: Animated.Value;
  color: string;
  mutedColor: string;
}) {
  const { styles } = useThemeStyles(createStyles);
  const center = canvasSize / 2;
  const sweep = 360 / ARC_SEGMENTS - ARC_GAP_DEGREES;
  const normalizedProgress =
    progress == null ? 1 : Math.max(0, Math.min(1, progress));
  const rotate = rotation.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.arcCanvas,
        {
          width: canvasSize,
          height: canvasSize,
          transform: [{ rotate }],
        },
      ]}
    >
      <Svg width={canvasSize} height={canvasSize}>
        {Array.from({ length: ARC_SEGMENTS }, (_, index) => {
          const start = index * (360 / ARC_SEGMENTS);
          const active = index / ARC_SEGMENTS < normalizedProgress;

          return (
            <Path
              key={index}
              d={describeArc(center, radius, start, start + sweep)}
              fill="none"
              stroke={active ? color : mutedColor}
              strokeWidth={5}
              strokeLinecap="round"
            />
          );
        })}
      </Svg>
    </Animated.View>
  );
}

export function LevelNode({
  status,
  icon,
  size = DEFAULT_SIZE,
  onPress,
  disabled = false,
  progress,
  testID,
  accessibilityLabel,
  accessibilityValue,
  selected,
}: LevelNodeProps) {
  const { colors, styles: componentStyles } = useThemeStyles(createStyles);
  const rotation = useRef(new Animated.Value(0)).current;
  const depth = Math.max(8, Math.round(size * 0.15));
  const shellWidth = size + 8;
  const shellHeight = size + depth;
  const active = status === 'active';
  const completed = status === 'completed';
  const locked = status === 'locked';
  const arcCanvasSize = size + 26;

  useEffect(() => {
    if (!active) {
      rotation.setValue(0);
      return;
    }

    const animation = Animated.loop(
      Animated.timing(rotation, {
        toValue: 1,
        duration: 7000,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    );
    animation.start();
    return () => animation.stop();
  }, [active, rotation]);

  const sideColor = completed
    ? colors.nodeCompletedSide
    : active
    ? colors.nodeActiveSide
    : colors.nodeLockedSide;
  const faceColor = completed
    ? colors.nodeCompletedFace
    : active
    ? colors.accent
    : colors.nodeLockedFace;

  return (
    <View
      style={[
        componentStyles.shell,
        { width: shellWidth, height: shellHeight },
      ]}
      pointerEvents="box-none"
    >
      {active && (
        <ProgressArcs
          canvasSize={arcCanvasSize}
          radius={size / 2 + 8}
          progress={progress}
          rotation={rotation}
          color={colors.accent}
          mutedColor={colors.accentBorder}
        />
      )}

      <View
        style={[
          componentStyles.groundShadow,
          {
            width: size * 0.76,
            height: Math.max(12, size * 0.2),
            left: (shellWidth - size * 0.76) / 2,
            backgroundColor: colors.nodeShadow,
            shadowColor: colors.nodeShadow,
          },
        ]}
      />

      <Pressable
        testID={testID}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        accessibilityState={{ disabled, selected }}
        accessibilityValue={accessibilityValue}
        disabled={disabled}
        onPress={onPress}
        style={({ pressed }) => [
          componentStyles.button,
          { width: shellWidth, height: shellHeight },
          pressed && !disabled && componentStyles.buttonPressed,
        ]}
      >
        <View
          style={[
            componentStyles.base,
            {
              width: size + 4,
              height: size + 4,
              top: depth,
              borderRadius: (size + 4) / 2,
              backgroundColor: sideColor,
            },
          ]}
        />

        <View
          style={[
            componentStyles.face,
            {
              width: size,
              height: size,
              borderRadius: size / 2,
              backgroundColor: faceColor,
              borderColor: colors.nodeHighlight,
            },
            completed && componentStyles.completedFaceShadow,
            active && componentStyles.activeFaceShadow,
          ]}
        >
          <View
            pointerEvents="none"
            style={[
              componentStyles.topHighlight,
              {
                left: size * 0.16,
                right: size * 0.16,
                top: size * 0.075,
                height: size * 0.34,
                borderRadius: size * 0.22,
                backgroundColor: colors.nodeHighlight,
              },
              locked
                ? componentStyles.topHighlightLocked
                : componentStyles.topHighlightDefault,
            ]}
          />
          <View
            pointerEvents="none"
            style={[
              componentStyles.bottomShade,
              {
                left: size * 0.13,
                right: size * 0.13,
                bottom: size * 0.05,
                height: size * 0.23,
                borderRadius: size * 0.2,
                backgroundColor: sideColor,
              },
              locked
                ? componentStyles.bottomShadeLocked
                : componentStyles.bottomShadeDefault,
            ]}
          />

          {active ? (
            <View
              style={[
                componentStyles.activeCenter,
                {
                  width: size - 14,
                  height: size - 14,
                  borderRadius: (size - 14) / 2,
                  backgroundColor: colors.nodeActiveFace,
                  borderColor: colors.accentBorder,
                },
              ]}
            >
              <Text style={[componentStyles.icon, { color: colors.onAccent }]}>
                {icon}
              </Text>
            </View>
          ) : (
            <View
              style={[
                componentStyles.innerRing,
                {
                  width: size - 10,
                  height: size - 10,
                  borderRadius: (size - 10) / 2,
                  borderColor: colors.nodeHighlight,
                },
              ]}
            >
              <Text
                style={[
                  componentStyles.icon,
                  { color: colors.onAccent },
                  completed && componentStyles.completedIcon,
                  locked && {
                    color: colors.onCanvasMuted,
                    fontSize: fontSize[20],
                  },
                  locked && componentStyles.lockedIcon,
                ]}
              >
                {icon}
              </Text>
            </View>
          )}
        </View>
      </Pressable>
    </View>
  );
}

const createStyles = ({ colors, shadows }: AppTheme) =>
  StyleSheet.create({
    shell: {
      position: 'relative',
      alignItems: 'center',
      overflow: 'visible',
    },
    arcCanvas: {
      position: 'absolute',
      left: -10,
      top: -13,
      zIndex: 1,
    },
    groundShadow: {
      position: 'absolute',
      bottom: -7,
      zIndex: 0,
      borderRadius: radii.full,
      opacity: 0.42,
      shadowOffset: { width: 0, height: 5 },
      shadowOpacity: 0.45,
      shadowRadius: 8,
      elevation: 2,
    },
    button: {
      zIndex: 2,
    },
    buttonPressed: {
      transform: [{ translateY: 5 }, { scale: 0.97 }],
    },
    base: {
      position: 'absolute',
      left: 2,
    },
    face: {
      position: 'absolute',
      left: 4,
      top: 0,
      alignItems: 'center',
      justifyContent: 'center',
      overflow: 'hidden',
      borderTopWidth: 2,
      borderLeftWidth: 2,
      borderRightWidth: 1,
      borderBottomWidth: 1,
    },
    completedFaceShadow: {
      ...shadows.sm,
    },
    activeFaceShadow: {
      ...shadows.md,
      shadowColor: colors.accent,
    },
    topHighlight: {
      position: 'absolute',
    },
    topHighlightDefault: {
      opacity: 0.44,
    },
    topHighlightLocked: {
      opacity: 0.2,
    },
    bottomShade: {
      position: 'absolute',
    },
    bottomShadeDefault: {
      opacity: 0.16,
    },
    bottomShadeLocked: {
      opacity: 0.2,
    },
    activeCenter: {
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1.5,
      zIndex: 2,
    },
    innerRing: {
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1.5,
      zIndex: 2,
    },
    icon: {
      ...fontStyles.arabic.bold,
      fontSize: fontSize[28],
      lineHeight: arabicLineHeight(fontSize[28]),
      textAlign: 'center',
      includeFontPadding: false,
    },
    completedIcon: {
      ...fontStyles.sans.bold,
      lineHeight: bodyLineHeight(fontSize[28]),
      marginTop: -2,
    },
    lockedIcon: {
      opacity: 0.74,
    },
  });
