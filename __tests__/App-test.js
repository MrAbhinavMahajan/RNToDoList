import React from 'react';
import {Alert, Text, TextInput, TouchableHighlight} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import renderer, {act} from 'react-test-renderer';
import App from '../src/app/App';

const STORAGE_KEY = 'TO_DO_LIST_DATA';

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
  expect(shownTexts(root)).toEqual(['To dos', 0, 'No task added yet!', '+']);
});

it.each(['not json', '5', 'null', '[null, {"task": 7}]'])(
  'ignores unusable stored data: %s',
  async stored => {
    await AsyncStorage.setItem(STORAGE_KEY, stored);
    const root = await renderApp();
    expect(shownTexts(root)).toContain('No task added yet!');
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

it.each(['', '   '])('rejects the blank task "%s"', async blank => {
  const root = await renderApp();
  await submit(root, blank);
  expect(Alert.alert).toHaveBeenCalledWith(
    'Task?',
    'Please enter a valid task!',
  );
  expect(shownTexts(root)).toContain('No task added yet!');
});

it('removes only the pressed task, also after an earlier removal', async () => {
  await AsyncStorage.setItem(
    STORAGE_KEY,
    '[{"task":"a"},{"task":"b"},{"task":"c"}]',
  );
  const root = await renderApp();
  const press = async index =>
    act(async () =>
      root.findAllByType(TouchableHighlight)[index].props.onPress(),
    );
  await press(0);
  await press(1);
  expect(shownTexts(root)).toEqual(['To dos', 1, 'b', '+']);
  expect(await storedTasks()).toEqual(['b']);
});
