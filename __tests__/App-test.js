import React from 'react';
import {
  AccessibilityInfo,
  Alert,
  Animated,
  Text,
  TextInput,
  TouchableHighlight,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import renderer, {act} from 'react-test-renderer';
import App from '../src/app/App';
import {ErrorBoundary} from '../src/app/ErrorBoundary';

const STORAGE_KEY = 'TO_DO_LIST_DATA';
const EMPTY_STATE = 'Nothing to do yet. Add your first task below.';

// motion.ts registers this listener once, when App is imported.
const [, setReduceMotion] = AccessibilityInfo.addEventListener.mock.calls.find(
  ([event]) => event === 'reduceMotionChanged',
);

afterEach(() => jest.restoreAllMocks());

const renderApp = async () => {
  let app;
  await act(async () => {
    app = renderer.create(<App />);
  });
  return app.root;
};

const shownTexts = root =>
  root
    .findAllByType(Text)
    .map(text => text.props.children)
    .filter(text => text !== 'Delete');

const storedTasks = async () =>
  JSON.parse(await AsyncStorage.getItem(STORAGE_KEY)).map(entry => entry.task);

const submit = async (root, text) => {
  await act(async () => root.findByType(TextInput).props.onChangeText(text));
  const buttons = root.findAllByType(TouchableHighlight);
  await act(async () => buttons[buttons.length - 1].props.onPress());
};

beforeEach(async () => {
  jest.clearAllMocks();
  await AsyncStorage.clear();
  jest.spyOn(Alert, 'alert').mockImplementation(() => {});
});

it('shows the empty state when nothing is stored', async () => {
  const root = await renderApp();
  expect(shownTexts(root)).toEqual(['To dos', 0, EMPTY_STATE, '+']);
});

it.each(['not json', '5', 'null', '[null, {"task": 7}]'])(
  'ignores unusable stored data: %s',
  async stored => {
    await AsyncStorage.setItem(STORAGE_KEY, stored);
    const root = await renderApp();
    expect(shownTexts(root)).toContain(EMPTY_STATE);
    expect(await AsyncStorage.getItem(STORAGE_KEY)).toBe(stored);
  },
);

it('keeps a backup of damaged data before the first change', async () => {
  const damaged = '[{"task":"milk"},{"task":7}]';
  await AsyncStorage.setItem(STORAGE_KEY, damaged);
  const root = await renderApp();
  await submit(root, 'eggs');
  const keys = await AsyncStorage.getAllKeys();
  const backupKey = keys.find(key => key.startsWith(`${STORAGE_KEY}_BACKUP_`));
  expect(await AsyncStorage.getItem(backupKey)).toBe(damaged);
  expect(await storedTasks()).toEqual(['eggs', 'milk']);
});

it('blocks the list after a failed read and loads on "Try again"', async () => {
  await AsyncStorage.setItem(STORAGE_KEY, '[{"task":"milk"}]');
  AsyncStorage.getItem.mockRejectedValueOnce(new Error('storage offline'));
  jest.spyOn(console, 'warn').mockImplementation(() => {});
  const root = await renderApp();
  expect(shownTexts(root)).toEqual(["Couldn't load your tasks.", 'Try again']);
  expect(root.findAllByType(TextInput)).toHaveLength(0);
  await act(async () => root.findByType(TouchableHighlight).props.onPress());
  expect(shownTexts(root)).toEqual(['To dos', 1, 'milk', '+']);
});

it('shows a recovery screen when a render fails', async () => {
  jest.spyOn(console, 'error').mockImplementation(() => {});
  let shouldFail = true;
  const Unstable = () => {
    if (shouldFail) {
      throw new Error('render failed');
    }
    return <Text>recovered</Text>;
  };
  let tree;
  await act(async () => {
    tree = renderer.create(
      <ErrorBoundary>
        <Unstable />
      </ErrorBoundary>,
    );
  });
  expect(shownTexts(tree.root)).toEqual(['Something went wrong.', 'Try again']);
  shouldFail = false;
  await act(async () =>
    tree.root.findByType(TouchableHighlight).props.onPress(),
  );
  expect(shownTexts(tree.root)).toEqual(['recovered']);
});

it('loads tasks saved without ids', async () => {
  await AsyncStorage.setItem(STORAGE_KEY, '[{"task":"milk"},{"task":"eggs"}]');
  const root = await renderApp();
  expect(shownTexts(root)).toEqual(['To dos', 2, 'milk', 'eggs', '+']);
});

it('adds a trimmed task at the top, saves it and clears the input', async () => {
  await AsyncStorage.setItem(STORAGE_KEY, '[{"task":"milk"}]');
  const root = await renderApp();
  await submit(root, '  eggs  ');
  expect(shownTexts(root)).toEqual(['To dos', 2, 'eggs', 'milk', '+']);
  expect(await storedTasks()).toEqual(['eggs', 'milk']);
  expect(root.findByType(TextInput).props.value).toBe('');
});

it('adds a task with the keyboard return key', async () => {
  const root = await renderApp();
  const input = () => root.findByType(TextInput);
  await act(async () => input().props.onChangeText('eggs'));
  await act(async () => input().props.onSubmitEditing());
  expect(await storedTasks()).toEqual(['eggs']);
  expect(input().props.blurOnSubmit).toBe(false);
});

it.each(['', '   '])(
  'rejects the blank task "%s" without a dialog',
  async blank => {
    const root = await renderApp();
    await submit(root, blank);
    expect(Alert.alert).not.toHaveBeenCalled();
    expect(AccessibilityInfo.announceForAccessibility).toHaveBeenCalledWith(
      'Enter a task first',
    );
    expect(shownTexts(root)).toContain(EMPTY_STATE);
  },
);

describe('with three stored tasks', () => {
  let root;
  const press = async label => {
    const button = root
      .findAllByType(TouchableHighlight)
      .find(candidate => candidate.findByType(Text).props.children === label);
    await act(async () => button.props.onPress());
  };

  beforeEach(async () => {
    await AsyncStorage.setItem(
      STORAGE_KEY,
      '[{"task":"a"},{"task":"b"},{"task":"c"}]',
    );
    root = await renderApp();
  });

  it('removes only the pressed task, also after an earlier removal', async () => {
    await press('a');
    await press('c');
    expect(shownTexts(root)).toEqual([
      'To dos',
      1,
      'b',
      'Task removed',
      'Undo',
      '+',
    ]);
    expect(await storedTasks()).toEqual(['b']);
  });

  it('restores a removed task to its position and announces the removal', async () => {
    await press('b');
    expect(AccessibilityInfo.announceForAccessibility).toHaveBeenCalledWith(
      'Task removed',
    );
    await press('Undo');
    expect(shownTexts(root)).toEqual(['To dos', 3, 'a', 'b', 'c', '+']);
    expect(await storedTasks()).toEqual(['a', 'b', 'c']);
  });

  it('keeps the undo offer with no time limit, until the next new task', async () => {
    jest.useFakeTimers();
    await press('b');
    await act(async () => jest.advanceTimersByTime(60000));
    jest.useRealTimers();
    expect(shownTexts(root)).toContain('Undo');
    await submit(root, 'new');
    expect(shownTexts(root)).not.toContain('Undo');
  });

  it('offers retry and undo together when a save fails', async () => {
    AsyncStorage.setItem.mockRejectedValueOnce(new Error('disk full'));
    jest.spyOn(console, 'warn').mockImplementation(() => {});
    await press('b');
    expect(shownTexts(root)).toEqual(
      expect.arrayContaining(['Undo', "Couldn't save your tasks.", 'Retry']),
    );
    expect(await storedTasks()).toEqual(['a', 'b', 'c']);
    await press('Retry');
    expect(shownTexts(root)).not.toContain("Couldn't save your tasks.");
    expect(await storedTasks()).toEqual(['a', 'c']);
  });

  it('keeps the newest list when an earlier save is slow', async () => {
    const writeNow = AsyncStorage.setItem.getMockImplementation();
    let finishSlowWrite;
    AsyncStorage.setItem.mockImplementationOnce(
      (...args) =>
        new Promise(resolve => {
          finishSlowWrite = () => resolve(writeNow(...args));
        }),
    );
    await press('a');
    await press('b');
    await act(async () => finishSlowWrite());
    expect(await storedTasks()).toEqual(['c']);
  });

  it('skips the shake and press animations when Reduce Motion is on', async () => {
    const spring = jest.spyOn(Animated, 'spring');
    const addButton = () => root.findAllByType(TouchableHighlight).pop();

    setReduceMotion(true);
    await submit(root, '');
    await act(async () => addButton().props.onPressIn());
    expect(spring).not.toHaveBeenCalled();

    setReduceMotion(false);
    await submit(root, '');
    expect(spring).toHaveBeenCalledTimes(1);
  });
});
