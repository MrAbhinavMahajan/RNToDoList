import React, {useRef, useState} from 'react';
import {
  AccessibilityInfo,
  Animated,
  StyleProp,
  StyleSheet,
  Text,
  TextInput,
  TouchableHighlight,
  View,
  ViewStyle,
} from 'react-native';
import Reanimated from 'react-native-reanimated';
import {moderateScale, scale} from 'react-native-size-matters';
import {COLORS, FOOTER_HEIGHT, HORIZONTAL_GAP} from '../theme';
import {isReduceMotionEnabled} from './motion';
import {usePressScale} from './usePressScale';

const SHAKE_OFFSETS = {
  inputRange: [0, 0.5, 1, 1.5, 2, 2.5, 3],
  outputRange: [0, -15, 0, 15, 0, -15, 0],
};

type Props = {
  onAdd: (task: string) => void;
  autoFocus: boolean;
  style: StyleProp<ViewStyle>;
};

export const TaskFooter = ({onAdd, autoFocus, style}: Props) => {
  const [draft, setDraft] = useState('');
  const shake = useRef(new Animated.Value(0)).current;
  const {scaleStyle, onPressIn, onPressOut} = usePressScale(0.1);

  const task = draft.trim();

  const submit = () => {
    if (task) {
      onAdd(task);
      setDraft('');
      return;
    }
    AccessibilityInfo.announceForAccessibility('Enter a task first');
    if (!isReduceMotionEnabled()) {
      shake.setValue(0);
      Animated.spring(shake, {toValue: 3, useNativeDriver: true}).start();
    }
  };

  const shakeStyle = {
    transform: [{translateX: shake.interpolate(SHAKE_OFFSETS)}],
  };

  return (
    <Reanimated.View style={[styles.container, style]}>
      <Animated.View style={[styles.inputSlot, shakeStyle]}>
        <View style={styles.inputWrapper}>
          <TextInput
            style={styles.input}
            placeholder="Add a task"
            placeholderTextColor={COLORS.basic700}
            autoFocus={autoFocus}
            value={draft}
            onChangeText={setDraft}
            onSubmitEditing={submit}
            returnKeyType="done"
            blurOnSubmit={false}
          />
        </View>
      </Animated.View>

      <Animated.View style={[scaleStyle, !task && styles.addButtonIdle]}>
        <TouchableHighlight
          onPress={submit}
          onPressIn={onPressIn}
          onPressOut={onPressOut}
          accessibilityRole="button"
          accessibilityLabel="Add task"
          style={styles.addButton}
          underlayColor={COLORS.basic500}>
          <Text style={styles.addIcon}>+</Text>
        </TouchableHighlight>
      </Animated.View>
    </Reanimated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    height: FOOTER_HEIGHT,
  },
  inputSlot: {
    flex: 1,
    marginRight: HORIZONTAL_GAP,
  },
  inputWrapper: {
    flex: 1,
    paddingHorizontal: HORIZONTAL_GAP,
    borderRadius: scale(30),
    backgroundColor: COLORS.basic100,
  },
  input: {
    flex: 1,
    fontSize: moderateScale(15),
    color: COLORS.black,
  },
  addButton: {
    height: '100%',
    aspectRatio: 1,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 1000,
    backgroundColor: COLORS.basic100,
  },
  addButtonIdle: {
    opacity: 0.5,
  },
  addIcon: {
    position: 'absolute',
    zIndex: 1,
    fontSize: moderateScale(25),
    fontWeight: '400',
    color: COLORS.basic900,
    textAlign: 'center',
    textAlignVertical: 'center',
  },
});
