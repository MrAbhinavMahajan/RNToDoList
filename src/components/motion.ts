import {AccessibilityInfo} from 'react-native';

let reduceMotion = false;
const setReduceMotion = (enabled: boolean) => {
  reduceMotion = enabled;
};

AccessibilityInfo.isReduceMotionEnabled().then(setReduceMotion);
AccessibilityInfo.addEventListener('reduceMotionChanged', setReduceMotion);

/** Follows the system "Reduce Motion" setting for the life of the app. */
export const isReduceMotionEnabled = () => reduceMotion;
