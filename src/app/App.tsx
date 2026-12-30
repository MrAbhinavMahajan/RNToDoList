import React, {useCallback} from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  ListRenderItemInfo,
  Platform,
  SafeAreaView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import DeviceInfo from 'react-native-device-info';
import {GestureHandlerRootView} from 'react-native-gesture-handler';
import Animated, {
  interpolate,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import {moderateScale, scale} from 'react-native-size-matters';
import {MessageScreen} from '../components/MessageScreen';
import {NoticeBar} from '../components/NoticeBar';
import {TaskCard} from '../components/TaskCard';
import {TaskFooter} from '../components/TaskFooter';
import {COLORS, FOOTER_HEIGHT, HORIZONTAL_GAP, VERTICAL_GAP} from '../theme';
import {ErrorBoundary} from './ErrorBoundary';
import {Task, useTasks} from './useTasks';

const FOOTER_HIDE_SCROLL_OFFSET = 10;

const keyExtractor = (entry: Task) => entry.id;

const EmptyList = () => (
  <View style={styles.emptyList}>
    <Text style={styles.emptyListInfo}>
      Nothing to do yet. Add your first task below.
    </Text>
  </View>
);

const TaskScreen = () => {
  const {
    tasks,
    loadFailed,
    retryLoad,
    addTask,
    removeTask,
    canUndoRemove,
    undoRemove,
    saveFailed,
    retrySave,
  } = useTasks();

  const footerVisibility = useSharedValue(1);
  const lastScrollOffset = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler({
    onScroll: event => {
      const offset = event.contentOffset.y;
      const isNearTop = offset < FOOTER_HIDE_SCROLL_OFFSET;
      const isScrollingUp = offset < lastScrollOffset.value;
      lastScrollOffset.value = offset;
      footerVisibility.value = withSpring(isNearTop || isScrollingUp ? 1 : 0);
    },
  });
  const footerStyle = useAnimatedStyle(() => ({
    opacity: footerVisibility.value,
    marginTop: interpolate(
      footerVisibility.value,
      [0, 1],
      [-FOOTER_HEIGHT, VERTICAL_GAP],
    ),
    marginBottom: interpolate(
      footerVisibility.value,
      [0, 1],
      [0, VERTICAL_GAP],
    ),
  }));

  const renderTask = useCallback(
    ({item}: ListRenderItemInfo<Task>) => (
      <TaskCard id={item.id} task={item.task} onRemove={removeTask} />
    ),
    [removeTask],
  );

  if (loadFailed) {
    return (
      <MessageScreen
        message="Couldn't load your tasks."
        actionLabel="Try again"
        onAction={retryLoad}
      />
    );
  }

  if (!tasks) {
    return <ActivityIndicator style={styles.loader} />;
  }

  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaView style={styles.safeArea}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.container}>
          <View style={styles.header}>
            <Text style={styles.title}>To dos</Text>
            <Text style={[styles.title, styles.counter]}>{tasks.length}</Text>
          </View>

          <Animated.FlatList
            data={tasks}
            renderItem={renderTask}
            keyExtractor={keyExtractor}
            ListEmptyComponent={EmptyList}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            onScroll={onScroll}
            scrollEventThrottle={16}
          />
          {canUndoRemove && (
            <NoticeBar
              message="Task removed"
              actionLabel="Undo"
              onAction={undoRemove}
            />
          )}
          {saveFailed && (
            <NoticeBar
              message="Couldn't save your tasks."
              actionLabel="Retry"
              onAction={retrySave}
            />
          )}

          <TaskFooter
            onAdd={addTask}
            autoFocus={tasks.length === 0}
            style={footerStyle}
          />
        </KeyboardAvoidingView>
      </SafeAreaView>
    </GestureHandlerRootView>
  );
};

const hasAndroidNotch = Platform.OS === 'android' && DeviceInfo.hasNotch();

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  loader: {
    flex: 1,
    justifyContent: 'center',
    backgroundColor: COLORS.basic900,
  },
  safeArea: {
    flex: 1,
    paddingTop: hasAndroidNotch ? StatusBar.currentHeight : 0,
    backgroundColor: COLORS.basic900,
  },
  container: {
    flex: 1,
    paddingHorizontal: HORIZONTAL_GAP,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: VERTICAL_GAP,
  },
  title: {
    fontSize: moderateScale(40),
    fontWeight: '600',
    color: COLORS.info200,
    textTransform: 'capitalize',
  },
  counter: {
    flexShrink: -1,
    marginLeft: HORIZONTAL_GAP,
    color: COLORS.danger600,
  },
  emptyList: {
    padding: scale(12),
    borderRadius: moderateScale(10),
    backgroundColor: COLORS.info200,
  },
  emptyListInfo: {
    fontSize: moderateScale(15),
    fontWeight: '500',
    color: COLORS.black,
  },
});

const App = () => (
  <ErrorBoundary>
    <StatusBar barStyle="light-content" backgroundColor={COLORS.basic900} />
    <TaskScreen />
  </ErrorBoundary>
);

export default App;
