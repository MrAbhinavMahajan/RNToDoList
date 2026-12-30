import React from 'react';
import {StyleSheet, Text, TouchableHighlight, View} from 'react-native';
import {moderateScale, scale} from 'react-native-size-matters';
import {COLORS, HORIZONTAL_GAP, VERTICAL_GAP} from '../theme';

type Props = {
  message: string;
  actionLabel: string;
  onAction: () => void;
};

/** Full-screen message with one recovery action. */
export const MessageScreen = ({message, actionLabel, onAction}: Props) => (
  <View style={styles.screen}>
    <Text style={styles.message} accessibilityRole="alert">
      {message}
    </Text>
    <TouchableHighlight
      onPress={onAction}
      accessibilityRole="button"
      style={styles.action}
      underlayColor={COLORS.basic500}>
      <Text style={styles.actionLabel}>{actionLabel}</Text>
    </TouchableHighlight>
  </View>
);

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: HORIZONTAL_GAP,
    backgroundColor: COLORS.basic900,
  },
  message: {
    marginBottom: VERTICAL_GAP,
    fontSize: moderateScale(18),
    textAlign: 'center',
    color: COLORS.info200,
  },
  action: {
    paddingVertical: scale(12),
    paddingHorizontal: scale(24),
    borderRadius: scale(30),
    backgroundColor: COLORS.basic100,
  },
  actionLabel: {
    fontSize: moderateScale(15),
    fontWeight: '600',
    color: COLORS.basic900,
  },
});
