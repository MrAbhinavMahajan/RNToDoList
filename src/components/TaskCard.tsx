import React, {memo, useCallback} from 'react';
import {
  Animated,
  StyleSheet,
  Text,
  TouchableHighlight,
  View,
} from 'react-native';
import {Swipeable} from 'react-native-gesture-handler';
import {moderateScale, scale} from 'react-native-size-matters';
import {COLORS, HORIZONTAL_GAP, VERTICAL_GAP} from '../theme';
import {usePressScale} from './usePressScale';

const renderDeleteAction = () => (
  <View style={styles.deleteAction}>
    <Text style={styles.deleteTitle}>Delete</Text>
  </View>
);

type Props = {
  id: string;
  task: string;
  onRemove: (id: string) => void;
};

export const TaskCard = memo(({id, task, onRemove}: Props) => {
  const {scaleStyle, onPressIn, onPressOut} = usePressScale(0.9);
  const remove = useCallback(() => onRemove(id), [onRemove, id]);

  return (
    <Swipeable
      renderRightActions={renderDeleteAction}
      onSwipeableRightOpen={remove}>
      <Animated.View style={scaleStyle}>
        <TouchableHighlight
          onPress={remove}
          onPressIn={onPressIn}
          onPressOut={onPressOut}
          accessibilityRole="button"
          accessibilityHint="Removes this task"
          style={styles.card}
          underlayColor={COLORS.basic600}>
          <View style={styles.row}>
            <View style={styles.marker} />
            <Text style={styles.task}>{task}</Text>
          </View>
        </TouchableHighlight>
      </Animated.View>
    </Swipeable>
  );
});

const styles = StyleSheet.create({
  deleteAction: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'flex-end',
    marginBottom: VERTICAL_GAP,
    paddingHorizontal: HORIZONTAL_GAP,
    borderTopEndRadius: scale(10),
    backgroundColor: COLORS.darkYellow,
  },
  deleteTitle: {
    fontSize: moderateScale(15),
    fontWeight: '600',
    color: COLORS.black,
  },
  card: {
    marginBottom: VERTICAL_GAP,
    padding: scale(12),
    borderRadius: scale(10),
    backgroundColor: COLORS.basic100,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  marker: {
    width: scale(20),
    aspectRatio: 1,
    marginRight: scale(12),
    borderRadius: scale(4),
    backgroundColor: COLORS.info300,
  },
  task: {
    flexShrink: -1,
    fontSize: moderateScale(15),
    color: COLORS.black,
  },
});
