import {useRef} from 'react';
import {Animated} from 'react-native';
import {isReduceMotionEnabled} from './motion';

export const usePressScale = (pressedScale: number) => {
  const scale = useRef(new Animated.Value(1)).current;
  const springTo = (toValue: number) => () => {
    if (!isReduceMotionEnabled()) {
      Animated.spring(scale, {toValue, useNativeDriver: true}).start();
    }
  };

  return {
    scaleStyle: {transform: [{scale}]},
    onPressIn: springTo(pressedScale),
    onPressOut: springTo(1),
  };
};
