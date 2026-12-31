import React, { useEffect, useRef } from 'react';
import { Animated, Easing } from 'react-native';

interface HorizontalRevealProps {
  children: React.ReactNode;
  testID?: string;
}

export function HorizontalReveal({ children, testID }: HorizontalRevealProps) {
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const animation = Animated.timing(progress, {
      toValue: 1,
      duration: 240,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [progress]);

  return (
    <Animated.View
      testID={testID}
      style={{
        opacity: progress,
        transform: [
          {
            translateX: progress.interpolate({
              inputRange: [0, 1],
              outputRange: [-34, 0],
            }),
          },
        ],
      }}
    >
      {children}
    </Animated.View>
  );
}
