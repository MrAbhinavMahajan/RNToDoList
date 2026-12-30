import React, {useRef, useState} from 'react';
import {
  Alert,
  Animated,
  KeyboardAvoidingView,
  Platform,
  StyleProp,
  StyleSheet,
  Text,
  TextInput,
  TouchableHighlight,
  ViewStyle,
} from 'react-native';
import Reanimated from 'react-native-reanimated';
import {moderateScale, scale} from 'react-native-size-matters';
import {COLORS, FOOTER_HEIGHT, HORIZONTAL_GAP} from '../theme';
import {usePressScale} from './usePressScale';

const SHAKE_OFFSETS = {
  inputRange: [0, 0.5, 1, 1.5, 2, 2.5, 3],
  outputRange: [0, -15, 0, 15, 0, -15, 0],
};

type Props = {
  onAdd: (task: string) => void;
  style: StyleProp<ViewStyle>;
};

export const TaskFooter = ({onAdd, style}: Props) => {
  const [draft, setDraft] = useState('');
  const shake = useRef(new Animated.Value(0)).current;
  const {scaleStyle, onPressIn, onPressOut} = usePressScale(0.1);

  const submit = () => {
    const task = draft.trim();
    if (task) {
      onAdd(task);
      setDraft('');
      return;
    }
    shake.setValue(0);
    Animated.spring(shake, {toValue: 3, useNativeDriver: true}).start();
    Alert.alert('Task?', 'Please enter a valid task!');
  };

  const shakeStyle = {
    transform: [{translateX: shake.interpolate(SHAKE_OFFSETS)}],
  };

  return (
    <Reanimated.View style={[styles.container, style]}>
      <Animated.View style={[styles.inputSlot, shakeStyle]}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.inputWrapper}>
          <TextInput
            style={styles.input}
            placeholder="Write a task?"
            placeholderTextColor={COLORS.basic600}
            autoFocus
            value={draft}
            onChangeText={setDraft}
          />
        </KeyboardAvoidingView>
      </Animated.View>

      <Animated.View style={scaleStyle}>
        <TouchableHighlight
          onPress={submit}
          onPressIn={onPressIn}
          onPressOut={onPressOut}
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
