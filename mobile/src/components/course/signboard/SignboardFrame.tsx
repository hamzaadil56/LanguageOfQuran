import React, { useId } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { SIGNBOARD_GEOMETRY } from './signboardTheme';

interface SignboardFrameProps {
  width: number;
  height: number;
  testID?: string;
  children: React.ReactNode;
}

/**
 * Thick metallic-gold frame with a beveled outer lip and a recessed dark
 * inner border. The children are clipped inside the recessed parchment well.
 */
export function SignboardFrame({
  width,
  height,
  testID,
  children,
}: SignboardFrameProps) {
  const rawId = useId();
  const gradientPrefix = `frame-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const gold = `${gradientPrefix}-gold`;
  const light = `${gradientPrefix}-light`;

  return (
    <View testID={testID} style={[styles.frame, { width, height }]}>
      <Svg
        width={width}
        height={height}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      >
        <Defs>
          <LinearGradient id={gold} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor="#FFF0B8" />
            <Stop offset="0.14" stopColor="#F7D27A" />
            <Stop offset="0.33" stopColor="#D99B36" />
            <Stop offset="0.5" stopColor="#EEC05B" />
            <Stop offset="0.68" stopColor="#B87822" />
            <Stop offset="0.85" stopColor="#D8A13F" />
            <Stop offset="1" stopColor="#8B5517" />
          </LinearGradient>
          <LinearGradient id={light} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#FFFFFF" stopOpacity="0.42" />
            <Stop offset="0.24" stopColor="#FFFFFF" stopOpacity="0" />
            <Stop offset="0.72" stopColor="#4F2C05" stopOpacity="0" />
            <Stop offset="1" stopColor="#4F2C05" stopOpacity="0.42" />
          </LinearGradient>
        </Defs>
        <Rect
          x="0"
          y="0"
          width={width}
          height={height}
          rx="12"
          fill={`url(#${gold})`}
        />
        <Rect
          x="0"
          y="0"
          width={width}
          height={height}
          rx="12"
          fill={`url(#${light})`}
        />
        <Rect
          x="0.6"
          y="0.6"
          width={width - 1.2}
          height={height - 1.2}
          rx="11.5"
          fill="none"
          stroke="#6A3F0C"
          strokeWidth="1.2"
          opacity="0.78"
        />
        <Rect
          x="2.2"
          y="2.2"
          width={width - 4.4}
          height={height - 4.4}
          rx="10.2"
          fill="none"
          stroke="#FFF2C3"
          strokeWidth="1"
          opacity="0.34"
        />
      </Svg>

      <View pointerEvents="none" style={styles.topHighlight} />
      <View pointerEvents="none" style={styles.leftHighlight} />
      <View pointerEvents="none" style={styles.bottomShade} />
      <View pointerEvents="none" style={styles.rightShade} />
      <View pointerEvents="none" style={styles.innerGroove} />

      <View
        pointerEvents="box-none"
        style={[
          styles.well,
          {
            top: SIGNBOARD_GEOMETRY.frameThickness,
            left: SIGNBOARD_GEOMETRY.frameThickness,
            right: SIGNBOARD_GEOMETRY.frameThickness,
            bottom: SIGNBOARD_GEOMETRY.frameThickness,
            borderWidth: SIGNBOARD_GEOMETRY.innerBorderWidth,
          },
        ]}
      >
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    position: 'relative',
    borderRadius: 12,
    backgroundColor: '#D99B36',
    shadowColor: '#281B0B',
    shadowOffset: { width: 3, height: 8 },
    shadowOpacity: 0.28,
    shadowRadius: 10,
    elevation: 9,
  },
  topHighlight: {
    position: 'absolute',
    top: 1.6,
    left: 14,
    right: 14,
    height: 1.5,
    borderRadius: 1,
    backgroundColor: 'rgba(255, 247, 214, 0.76)',
  },
  leftHighlight: {
    position: 'absolute',
    top: 14,
    bottom: 14,
    left: 1.6,
    width: 1.8,
    borderRadius: 1,
    backgroundColor: 'rgba(255, 247, 214, 0.54)',
  },
  bottomShade: {
    position: 'absolute',
    bottom: 1.1,
    left: 13,
    right: 13,
    height: 2.2,
    borderRadius: 1,
    backgroundColor: 'rgba(84, 47, 5, 0.56)',
  },
  rightShade: {
    position: 'absolute',
    top: 13,
    bottom: 13,
    right: 1.1,
    width: 2.2,
    borderRadius: 1,
    backgroundColor: 'rgba(84, 47, 5, 0.46)',
  },
  innerGroove: {
    position: 'absolute',
    top: 5.3,
    left: 5.3,
    right: 5.3,
    bottom: 5.3,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: 'rgba(92, 52, 7, 0.55)',
  },
  well: {
    position: 'absolute',
    borderRadius: 8,
    backgroundColor: '#3B2B1D',
    overflow: 'hidden',
  },
});
