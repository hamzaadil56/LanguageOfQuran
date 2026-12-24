import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';
import { fontStyles } from '../../shared/theme/tokens';
import { useThemeStyles } from '../../shared/theme/ThemeProvider';

export type LevelNodeStatus = 'completed' | 'active' | 'locked';

interface LevelNodeProps {
  status: LevelNodeStatus;
  icon: string;
  size?: number;
  onPress?: () => void;
  disabled?: boolean;
  testID?: string;
  accessibilityLabel?: string;
  accessibilityValue?: { text: string };
  selected?: boolean;
}

export const LEVEL_NODE_DEFAULT_SIZE = 72;

export function levelNodeDepthForSize(size: number) {
  return Math.max(8, Math.round(size * 0.17));
}

function PadlockIcon({ size, color }: { size: number; color: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 32 32">
      <Path
        d="M10 14v-3.5a6 6 0 0 1 12 0V14"
        fill="none"
        stroke={color}
        strokeWidth={4}
        strokeLinecap="round"
      />
      <Rect x="7" y="13" width="18" height="14" rx="3" fill={color} />
    </Svg>
  );
}

export function LevelNode({
  status,
  icon,
  size = LEVEL_NODE_DEFAULT_SIZE,
  onPress,
  disabled = false,
  testID,
  accessibilityLabel,
  accessibilityValue,
  selected,
}: LevelNodeProps) {
  const { colors, styles } = useThemeStyles(createStyles);
  const [pressed, setPressed] = useState(false);
  const depth = levelNodeDepthForSize(size);
  const shellHeight = size + depth;
  const active = status === 'active';
  const completed = status === 'completed';
  const locked = status === 'locked';
  const iconSize = Math.round(size * 0.46);
  const glyphLineHeight = Math.round(size * 0.75);
  const faceOffset =
    pressed && !disabled ? Math.max(2, Math.round(depth * 0.55)) : 0;

  const sideColor = completed
    ? colors.nodeCompletedSide
    : active
    ? colors.nodeActiveSide
    : colors.nodeLockedSide;
  const faceColor = completed
    ? colors.nodeCompletedFace
    : active
    ? colors.nodeActiveFace
    : colors.nodeLockedFace;
  const glyphColor = completed
    ? colors.nodeCompletedGlyph
    : active
    ? colors.nodeActiveGlyph
    : colors.nodeLockedGlyph;

  return (
    <View
      style={[styles.shell, { width: size, height: shellHeight }]}
      pointerEvents="box-none"
    >
      <Pressable
        testID={testID}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        accessibilityState={{ disabled, selected }}
        accessibilityValue={accessibilityValue}
        disabled={disabled}
        onPress={onPress}
        onPressIn={() => !disabled && setPressed(true)}
        onPressOut={() => setPressed(false)}
        style={[styles.button, { width: size, height: shellHeight }]}
      >
        <View
          testID={testID ? `level-node-base-${testID}` : undefined}
          style={[
            styles.base,
            {
              width: size,
              height: size,
              top: depth,
              borderRadius: size / 2,
              backgroundColor: sideColor,
            },
          ]}
        />

        <View
          testID={testID ? `level-node-face-${testID}` : undefined}
          style={[
            styles.face,
            {
              width: size,
              height: size,
              top: faceOffset,
              borderRadius: size / 2,
              backgroundColor: faceColor,
              borderColor: colors.nodeHighlight,
            },
          ]}
        >
          {completed && (
            <View
              pointerEvents="none"
              style={[
                styles.sheen,
                {
                  width: size * 0.22,
                  height: size * 1.34,
                  left: size * 0.57,
                  top: -size * 0.17,
                  borderRadius: size * 0.16,
                  backgroundColor: colors.nodeSheen,
                },
              ]}
            />
          )}

          <View style={styles.iconLayer} pointerEvents="none">
            {locked ? (
              <PadlockIcon size={Math.round(size * 0.4)} color={glyphColor} />
            ) : (
              <Text
                testID={testID ? `level-node-glyph-${testID}` : undefined}
                style={[
                  styles.icon,
                  {
                    color: glyphColor,
                    fontSize: iconSize,
                    lineHeight: glyphLineHeight,
                  },
                ]}
              >
                {icon}
              </Text>
            )}
          </View>
        </View>
      </Pressable>
    </View>
  );
}

const createStyles = () =>
  StyleSheet.create({
    shell: {
      position: 'relative',
      overflow: 'visible',
    },
    button: {
      position: 'relative',
      zIndex: 2,
    },
    base: {
      position: 'absolute',
      left: 0,
      zIndex: 1,
    },
    face: {
      position: 'absolute',
      left: 0,
      top: 0,
      alignItems: 'center',
      justifyContent: 'center',
      overflow: 'hidden',
      zIndex: 2,
    },
    sheen: {
      position: 'absolute',
      transform: [{ rotate: '34deg' }],
    },
    iconLayer: {
      position: 'absolute',
      top: 0,
      right: 0,
      bottom: 0,
      left: 0,
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 3,
    },
    icon: {
      ...fontStyles.arabic.bold,
      textAlign: 'center',
      includeFontPadding: false,
    },
  });
