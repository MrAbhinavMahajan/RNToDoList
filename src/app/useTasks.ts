import {useCallback, useEffect, useReducer, useRef, useState} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type Task = {id: string; task: string};

type RemovedTask = {task: Task; index: number};
type State = {tasks: Task[] | null; lastRemoved: RemovedTask | null};
type Action =
  | {type: 'loaded'; tasks: Task[]}
  | {type: 'add'; task: Task}
  | {type: 'remove'; id: string}
  | {type: 'undoRemove'}
  | {type: 'forgetRemoved'};

const STORAGE_KEY = 'TO_DO_LIST_DATA';
const UNDO_WINDOW_MS = 5000;

let lastId = 0;
const createId = () => `${Date.now().toString(36)}-${++lastId}`;

// Entries saved by earlier versions have no id.
type StoredTask = {id?: string; task: string};

const isStoredTask = (entry: unknown): entry is StoredTask =>
  typeof (entry as Partial<StoredTask> | null)?.task === 'string';

const parseTasks = (json: string | null): Task[] => {
  try {
    const stored: unknown = JSON.parse(json ?? 'null');
    return Array.isArray(stored)
      ? stored
          .filter(isStoredTask)
          .map(({id = createId(), task}) => ({id, task}))
      : [];
  } catch {
    return [];
  }
};

const reducer = (state: State, action: Action): State => {
  const tasks = state.tasks ?? [];
  const {lastRemoved} = state;

  switch (action.type) {
    case 'loaded':
      return {tasks: action.tasks, lastRemoved: null};
    case 'add':
      return {
        tasks: [action.task, ...tasks],
        lastRemoved: lastRemoved && {
          ...lastRemoved,
          index: lastRemoved.index + 1,
        },
      };
    case 'remove': {
      const index = tasks.findIndex(entry => entry.id === action.id);
      return index < 0
        ? state
        : {
            tasks: tasks.filter(entry => entry.id !== action.id),
            lastRemoved: {task: tasks[index], index},
          };
    }
    case 'undoRemove':
      return lastRemoved
        ? {
            tasks: [
              ...tasks.slice(0, lastRemoved.index),
              lastRemoved.task,
              ...tasks.slice(lastRemoved.index),
            ],
            lastRemoved: null,
          }
        : state;
    case 'forgetRemoved':
      return {...state, lastRemoved: null};
  }
};

/** `tasks` is null until the stored list is loaded. */
export const useTasks = () => {
  const [{tasks, lastRemoved}, dispatch] = useReducer(reducer, {
    tasks: null,
    lastRemoved: null,
  });
  const [saveFailed, setSaveFailed] = useState(false);
  const storedTasks = useRef<Task[] | null>(null);

  const save = useCallback(
    (toSave: Task[]) =>
      AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(toSave)).then(
        () => setSaveFailed(false),
        error => {
          console.warn('Could not save tasks', error);
          setSaveFailed(true);
        },
      ),
    [],
  );

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then(parseTasks, error => {
        console.warn('Could not load tasks', error);
        return [];
      })
      .then(loaded => {
        storedTasks.current = loaded;
        dispatch({type: 'loaded', tasks: loaded});
      });
  }, []);

  useEffect(() => {
    if (!tasks || tasks === storedTasks.current) {
      return;
    }
    storedTasks.current = tasks;
    save(tasks);
  }, [tasks, save]);

  useEffect(() => {
    if (!lastRemoved) {
      return;
    }
    const timer = setTimeout(
      () => dispatch({type: 'forgetRemoved'}),
      UNDO_WINDOW_MS,
    );
    return () => clearTimeout(timer);
  }, [lastRemoved]);

  const addTask = useCallback(
    (task: string) => dispatch({type: 'add', task: {id: createId(), task}}),
    [],
  );
  const removeTask = useCallback(
    (id: string) => dispatch({type: 'remove', id}),
    [],
  );
  const undoRemove = useCallback(() => dispatch({type: 'undoRemove'}), []);
  const retrySave = useCallback(() => tasks && save(tasks), [tasks, save]);

  return {
    tasks,
    addTask,
    removeTask,
    canUndoRemove: lastRemoved !== null,
    undoRemove,
    saveFailed,
    retrySave,
  };
};
