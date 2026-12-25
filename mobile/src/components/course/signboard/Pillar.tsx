import React, { useId } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, {
  Circle,
  Defs,
  LinearGradient,
  Path,
  Rect,
  Stop,
} from 'react-native-svg';
import { SIGNBOARD_GEOMETRY } from './signboardTheme';

type PillarSide = 'left' | 'right';

interface PillarProps {
  side: PillarSide;
  testID?: string;
  style?: StyleProp<ViewStyle>;
}

function PillarArtwork({ gradientPrefix }: { gradientPrefix: string }) {
  const body = `${gradientPrefix}-body`;
  const capHorizontal = `${gradientPrefix}-cap-horizontal`;
  const capVertical = `${gradientPrefix}-cap-vertical`;
  const baseHorizontal = `${gradientPrefix}-base-horizontal`;
  const baseLight = `${gradientPrefix}-base-light`;

  return (
    <Svg
      width={SIGNBOARD_GEOMETRY.pillarWidth}
      height={SIGNBOARD_GEOMETRY.pillarHeight}
      viewBox="0 0 34 180"
      style={styles.artwork}
    >
      <Defs>
        <LinearGradient id={body} x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor="#FFFDF7" />
          <Stop offset="0.18" stopColor="#F8F1E3" />
          <Stop offset="0.6" stopColor="#EDE1CC" />
          <Stop offset="0.84" stopColor="#D8C6A7" />
          <Stop offset="1" stopColor="#BFA983" />
        </LinearGradient>
        <LinearGradient id={capHorizontal} x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor="#FFF3BF" />
          <Stop offset="0.18" stopColor="#F8D77E" />
          <Stop offset="0.5" stopColor="#E5AE45" />
          <Stop offset="0.78" stopColor="#C48826" />
          <Stop offset="1" stopColor="#95601A" />
        </LinearGradient>
        <LinearGradient id={capVertical} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#FFF2BE" />
          <Stop offset="0.32" stopColor="#F2C55D" />
          <Stop offset="0.68" stopColor="#C98B2B" />
          <Stop offset="1" stopColor="#8F5916" />
        </LinearGradient>
        <LinearGradient id={baseHorizontal} x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor="#FFFDF7" />
          <Stop offset="0.2" stopColor="#F7F0E1" />
          <Stop offset="0.65" stopColor="#E8DCC5" />
          <Stop offset="0.9" stopColor="#CDBB99" />
          <Stop offset="1" stopColor="#B9A37D" />
        </LinearGradient>
        <LinearGradient id={baseLight} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#FFFFFF" stopOpacity="0.45" />
          <Stop offset="0.35" stopColor="#FFFFFF" stopOpacity="0.05" />
          <Stop offset="0.7" stopColor="#5B3F19" stopOpacity="0" />
          <Stop offset="1" stopColor="#5B3F19" stopOpacity="0.22" />
        </LinearGradient>
      </Defs>

      {/* Main ivory pillar body with a lit left face and shaded right edge. */}
      <Rect
        x="5"
        y="14"
        width="24"
        height="152"
        rx="5"
        fill={`url(#${body})`}
      />
      <Rect
        x="7.2"
        y="18"
        width="2"
        height="136"
        rx="1"
        fill="#FFFFFF"
        opacity="0.72"
      />
      <Rect
        x="10.8"
        y="18"
        width="0.8"
        height="136"
        rx="0.4"
        fill="#FFFFFF"
        opacity="0.28"
      />
      <Rect
        x="23"
        y="17"
        width="4.2"
        height="148"
        rx="2.1"
        fill="#7A6038"
        opacity="0.22"
      />
      <Rect
        x="28"
        y="18"
        width="1"
        height="146"
        fill="#6B5230"
        opacity="0.26"
      />

      {/* Turned rings above and below the mounted board. */}
      <Rect x="5" y="26" width="24" height="2" fill="#A98D62" opacity="0.42" />
      <Rect
        x="5"
        y="28.4"
        width="24"
        height="1"
        fill="#FFFFFF"
        opacity="0.55"
      />
      <Rect x="5" y="143" width="24" height="2" fill="#A98D62" opacity="0.42" />
      <Rect
        x="5"
        y="145.4"
        width="24"
        height="1"
        fill="#FFFFFF"
        opacity="0.55"
      />

      {/* Shadow the decorative cap casts onto the pillar body. */}
      <Rect x="5" y="17" width="24" height="5" fill="#5F3F0D" opacity="0.32" />

      {/* Golden filial cap: domed crown, finial and stepped collar. */}
      <Path
        d="M4.5 17.5 L6.8 11.2 C7.6 9 11.7 8.4 14.4 6.2 C15.7 5.2 16.3 4.6 17 4.6 C17.7 4.6 18.3 5.2 19.6 6.2 C22.3 8.4 26.4 9 27.2 11.2 L29.5 17.5 Z"
        fill={`url(#${capVertical})`}
      />
      <Circle cx="17" cy="3.1" r="2.2" fill={`url(#${capHorizontal})`} />
      <Circle cx="16.3" cy="2.4" r="0.6" fill="#FFFFFF" opacity="0.68" />
      <Path
        d="M8.2 12.6 C9.2 10.7 12.5 10 14.8 8.2"
        fill="none"
        stroke="#FFF6D8"
        strokeWidth="1.1"
        strokeLinecap="round"
        opacity="0.66"
      />
      <Rect
        x="1.2"
        y="13"
        width="31.6"
        height="5.5"
        rx="2.4"
        fill={`url(#${capHorizontal})`}
      />
      <Rect
        x="4"
        y="13.8"
        width="26"
        height="1"
        rx="0.5"
        fill="#FFFFFF"
        opacity="0.5"
      />
      <Rect
        x="3.2"
        y="16.5"
        width="27.6"
        height="1.8"
        rx="0.9"
        fill="#6B430B"
        opacity="0.55"
      />

      {/* Stepped, wider foot with an upper collar and a grounded lower plinth. */}
      <Rect
        x="0.5"
        y="154.5"
        width="33"
        height="20"
        rx="5.5"
        fill={`url(#${baseHorizontal})`}
      />
      <Rect
        x="0.5"
        y="154.5"
        width="33"
        height="20"
        rx="5.5"
        fill={`url(#${baseLight})`}
      />
      <Rect
        x="2.5"
        y="148.5"
        width="29"
        height="11"
        rx="4"
        fill={`url(#${baseHorizontal})`}
      />
      <Rect
        x="2.5"
        y="148.5"
        width="29"
        height="11"
        rx="4"
        fill={`url(#${baseLight})`}
      />
      <Rect
        x="5"
        y="149.5"
        width="21"
        height="1.4"
        rx="0.7"
        fill="#FFFFFF"
        opacity="0.78"
      />
      <Rect
        x="4"
        y="157.2"
        width="26"
        height="2"
        rx="1"
        fill="#7A5B30"
        opacity="0.34"
      />
      <Rect
        x="25.6"
        y="156.5"
        width="6.2"
        height="16"
        rx="3"
        fill="#6B4F2B"
        opacity="0.2"
      />
      <Rect
        x="2.5"
        y="171.8"
        width="29"
        height="2.3"
        rx="1.1"
        fill="#5E451F"
        opacity="0.32"
      />
    </Svg>
  );
}

function Pillar({ side, testID, style }: PillarProps) {
  const rawId = useId();
  const gradientPrefix = `pillar-${side}-${rawId.replace(
    /[^a-zA-Z0-9_-]/g,
    '',
  )}`;

  return (
    <View
      testID={testID}
      style={[styles.root, style]}
      pointerEvents="none"
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <View style={styles.ambientShadowOuter} />
      <View style={styles.ambientShadowInner} />
      <PillarArtwork gradientPrefix={gradientPrefix} />
      <View style={styles.contactShadowOuter} />
      <View style={styles.contactShadowInner} />
    </View>
  );
}

export function LeftPillar({ testID, style }: Omit<PillarProps, 'side'>) {
  return <Pillar side="left" testID={testID} style={style} />;
}

export function RightPillar({ testID, style }: Omit<PillarProps, 'side'>) {
  return <Pillar side="right" testID={testID} style={style} />;
}

const styles = StyleSheet.create({
  root: {
    position: 'absolute',
    top: 0,
    width: SIGNBOARD_GEOMETRY.pillarWidth,
    height: SIGNBOARD_GEOMETRY.sceneHeight,
  },
  artwork: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
  ambientShadowOuter: {
    position: 'absolute',
    left: 10,
    top: 27,
    width: 20,
    height: 134,
    borderRadius: 11,
    backgroundColor: 'rgba(64, 45, 20, 0.08)',
  },
  ambientShadowInner: {
    position: 'absolute',
    left: 8,
    top: 22,
    width: 19,
    height: 138,
    borderRadius: 10,
    backgroundColor: 'rgba(64, 45, 20, 0.14)',
    shadowColor: '#33240F',
    shadowOffset: { width: 6, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 9,
  },
  contactShadowOuter: {
    position: 'absolute',
    left: 0.5,
    top: 170,
    width: 33,
    height: 12,
    borderRadius: 15,
    backgroundColor: 'rgba(58, 40, 17, 0.13)',
    shadowColor: '#241709',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.32,
    shadowRadius: 6,
  },
  contactShadowInner: {
    position: 'absolute',
    left: 3.5,
    top: 171.5,
    width: 27,
    height: 9,
    borderRadius: 13,
    backgroundColor: 'rgba(58, 40, 17, 0.2)',
  },
});
