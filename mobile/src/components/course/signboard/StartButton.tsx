import React, { useCallback, useId, useRef } from 'react';
import {
  Animated,
  Easing,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { useReducedMotion } from '../../../shared/hooks/useReducedMotion';
import { fontStyles } from '../../../shared/theme/tokens';

interface StartButtonProps {
  label: string;
  onPress?: () => void;
  disabled?: boolean;
  width: number;
  faceHeight: number;
  rowHeight: number;
  testID?: string;
  labelTestID?: string;
  accessibilityLabel?: string;
}

const PRESS_DEPTH = 2.5;

export function StartButton({
  label,
  onPress,
  disabled = false,
  width,
  faceHeight,
  rowHeight,
  testID,
  labelTestID,
  accessibilityLabel,
}: StartButtonProps) {
  const rawId = useId();
  const gradientId = `start-face-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const reducedMotion = useReducedMotion();
  const press = useRef(new Animated.Value(0)).current;
  const baseHeight = faceHeight + 4;

  const animatePress = useCallback(
    (toValue: number, duration: number) => {
      if (reducedMotion) {
        press.setValue(toValue);
        return;
      }
      Animated.timing(press, {
        toValue,
        duration: reducedMotion ? 0 : duration,
        easing:
          toValue === 1 ? Easing.out(Easing.quad) : Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start();
    },
    [press, reducedMotion],
  );

  const handlePressIn = useCallback(() => {
    if (!disabled) {
      animatePress(1, 80);
    }
  }, [animatePress, disabled]);

  const handlePressOut = useCallback(() => {
    animatePress(0, 140);
  }, [animatePress]);

  const faceTranslateY = press.interpolate({
    inputRange: [0, 1],
    outputRange: [0, PRESS_DEPTH],
  });
  const faceScale = press.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 0.985],
  });

  const stops = disabled
    ? { top: '#DCD3C2', middle: '#C4B79E', bottom: '#A99B82', edge: '#F0EADF' }
    : { top: '#FFD879', middle: '#FCAE24', bottom: '#E88B00', edge: '#FFF3C9' };
  const labelSize =
    faceHeight >= 35
      ? { fontSize: 16, lineHeight: 27 }
      : { fontSize: 15, lineHeight: 25 };

  return (
    <View
      style={[styles.slot, { width, height: rowHeight }]}
      pointerEvents="box-none"
    >
      <View
        pointerEvents="none"
        style={[
          styles.base,
          {
            width,
            height: baseHeight,
            top: rowHeight - baseHeight - 1,
            borderRadius: Math.round(faceHeight * 0.28),
          },
          disabled && styles.baseDisabled,
        ]}
      />
      <Animated.View
        style={[
          styles.faceMotion,
          {
            width,
            height: faceHeight,
            borderRadius: Math.round(faceHeight * 0.28),
            transform: [{ translateY: faceTranslateY }, { scale: faceScale }],
          },
        ]}
      >
        <Pressable
          testID={testID}
          accessibilityRole="button"
          accessibilityLabel={accessibilityLabel ?? label}
          accessibilityState={{ disabled }}
          disabled={disabled}
          onPress={onPress}
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
          hitSlop={{ top: 8, right: 8, bottom: 8, left: 8 }}
          style={styles.pressable}
        >
          <Svg
            width={width}
            height={faceHeight}
            style={styles.faceArtwork}
            pointerEvents="none"
          >
            <Defs>
              <LinearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor={stops.top} />
                <Stop offset="0.46" stopColor={stops.middle} />
                <Stop offset="1" stopColor={stops.bottom} />
              </LinearGradient>
            </Defs>
            <Rect
              x="0.5"
              y="0.5"
              width={width - 1}
              height={faceHeight - 1}
              rx={Math.round(faceHeight * 0.28)}
              fill={`url(#${gradientId})`}
            />
            <Rect
              x="4"
              y="1.5"
              width={width - 8}
              height="1.4"
              rx="0.7"
              fill={stops.edge}
              opacity="0.72"
            />
            <Rect
              x="3"
              y={faceHeight - 3}
              width={width - 6}
              height="1.6"
              rx="0.8"
              fill="#7D4200"
              opacity="0.34"
            />
          </Svg>
          <View pointerEvents="none" style={styles.gloss} />
          <Text
            testID={labelTestID}
            numberOfLines={1}
            maxFontSizeMultiplier={1.2}
            style={[styles.label, labelSize, disabled && styles.labelDisabled]}
          >
            {label}
          </Text>
        </Pressable>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  slot: {
    position: 'relative',
  },
  base: {
    position: 'absolute',
    left: 0,
    backgroundColor: '#8F4B06',
    shadowColor: '#5B3100',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.34,
    shadowRadius: 3,
    elevation: 2,
    zIndex: 1,
  },
  baseDisabled: {
    backgroundColor: '#786E5E',
    shadowOpacity: 0,
    elevation: 0,
  },
  faceMotion: {
    position: 'absolute',
    left: 0,
    top: 0,
    zIndex: 3,
    shadowColor: '#6B3A00',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.24,
    shadowRadius: 1.5,
    elevation: 6,
  },
  pressable: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 9,
  },
  faceArtwork: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
  gloss: {
    position: 'absolute',
    left: 7,
    top: 3,
    width: '42%',
    height: 3,
    borderRadius: 2,
    backgroundColor: 'rgba(255, 248, 222, 0.3)',
  },
  label: {
    ...fontStyles.arabic.bold,
    color: '#14213D',
    writingDirection: 'rtl',
    textAlign: 'center',
    includeFontPadding: false,
    textShadowColor: 'rgba(255, 241, 197, 0.65)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 0.4,
  },
  labelDisabled: {
    color: '#5D564C',
    textShadowColor: 'transparent',
  },
});
