import React, {useEffect} from 'react';
import {
  AccessibilityInfo,
  StyleSheet,
  Text,
  TouchableHighlight,
  View,
} from 'react-native';
import {moderateScale, scale} from 'react-native-size-matters';
import {COLORS, HORIZONTAL_GAP, VERTICAL_GAP} from '../theme';

type Props = {
  message: string;
  actionLabel: string;
  onAction: () => void;
};

export const NoticeBar = ({message, actionLabel, onAction}: Props) => {
  useEffect(() => {
    AccessibilityInfo.announceForAccessibility(message);
  }, [message]);

  return (
    <View style={styles.bar}>
      <Text style={styles.message}>{message}</Text>
      <TouchableHighlight
        onPress={onAction}
        accessibilityRole="button"
        hitSlop={styles.actionHitSlop}
        style={styles.action}
        underlayColor={COLORS.basic600}>
        <Text style={styles.actionLabel}>{actionLabel}</Text>
      </TouchableHighlight>
    </View>
  );
};

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: scale(8),
    paddingVertical: scale(8),
    paddingHorizontal: HORIZONTAL_GAP,
    borderRadius: scale(10),
    backgroundColor: COLORS.black,
  },
  message: {
    flexShrink: 1,
    fontSize: moderateScale(15),
    color: COLORS.basic100,
  },
  action: {
    marginLeft: HORIZONTAL_GAP,
    paddingVertical: scale(4),
    paddingHorizontal: scale(8),
    borderRadius: scale(6),
  },
  actionHitSlop: {
    top: VERTICAL_GAP,
    bottom: VERTICAL_GAP,
    left: HORIZONTAL_GAP,
    right: HORIZONTAL_GAP,
  },
  actionLabel: {
    fontSize: moderateScale(15),
    fontWeight: '600',
    color: COLORS.info200,
  },
});
