import React, { useEffect, useRef } from 'react';
import { Animated, Easing } from 'react-native';

interface HorizontalRevealProps {
  children: React.ReactNode;
}

export function HorizontalReveal({ children }: HorizontalRevealProps) {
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
