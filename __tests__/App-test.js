import React from 'react';
import {Alert, Text, TextInput, TouchableHighlight} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import renderer, {act} from 'react-test-renderer';
import App from '../src/app/App';

const STORAGE_KEY = 'TO_DO_LIST_DATA';
const EMPTY_STATE = 'Nothing to do yet. Add your first task below.';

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
    jest.useFakeTimers();
    await AsyncStorage.setItem(
      STORAGE_KEY,
      '[{"task":"a"},{"task":"b"},{"task":"c"}]',
    );
    root = await renderApp();
  });
  afterEach(() => jest.useRealTimers());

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

  it('restores a removed task to its position', async () => {
    await press('b');
    await press('Undo');
    expect(shownTexts(root)).toEqual(['To dos', 3, 'a', 'b', 'c', '+']);
    expect(await storedTasks()).toEqual(['a', 'b', 'c']);
  });

  it('restores to the same position after a new task is added', async () => {
    await press('b');
    await submit(root, 'new');
    await press('Undo');
    expect(await storedTasks()).toEqual(['new', 'a', 'b', 'c']);
  });

  it('withdraws the undo offer after 5 seconds', async () => {
    await press('b');
    await act(async () => jest.advanceTimersByTime(5000));
    expect(shownTexts(root)).toEqual(['To dos', 2, 'a', 'c', '+']);
    expect(await storedTasks()).toEqual(['a', 'c']);
  });

  it('offers a retry when a save fails', async () => {
    AsyncStorage.setItem.mockRejectedValueOnce(new Error('disk full'));
    jest.spyOn(console, 'warn').mockImplementation(() => {});
    await press('b');
    expect(shownTexts(root)).toContain("Couldn't save your tasks.");
    expect(await storedTasks()).toEqual(['a', 'b', 'c']);
    await press('Retry');
    expect(shownTexts(root)).not.toContain("Couldn't save your tasks.");
    expect(await storedTasks()).toEqual(['a', 'c']);
  });
});
