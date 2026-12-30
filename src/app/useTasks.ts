import {useCallback, useEffect, useReducer, useRef, useState} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type Task = {id: string; task: string};

type RemovedTask = {task: Task; index: number};
type State = {tasks: Task[] | null; lastRemoved: RemovedTask | null};
type Action =
  | {type: 'loaded'; tasks: Task[]}
  | {type: 'add'; task: Task}
  | {type: 'remove'; id: string}
  | {type: 'undoRemove'};

const STORAGE_KEY = 'TO_DO_LIST_DATA';

let lastId = 0;
const createId = () => `${Date.now().toString(36)}-${++lastId}`;

// Entries saved by earlier versions have no id.
type StoredTask = {id?: string; task: string};

const isStoredTask = (entry: unknown): entry is StoredTask =>
  typeof (entry as Partial<StoredTask> | null)?.task === 'string';

/** `isDamaged` is true when a part of the stored text cannot be used. */
const parseTasks = (json: string): {tasks: Task[]; isDamaged: boolean} => {
  let stored: unknown;
  try {
    stored = JSON.parse(json);
  } catch {
    stored = null;
  }
  const entries: unknown[] = Array.isArray(stored) ? stored : [];
  const tasks = entries
    .filter(isStoredTask)
    .map(({id = createId(), task}) => ({id, task}));

  return {
    tasks,
    isDamaged: !Array.isArray(stored) || tasks.length !== entries.length,
  };
};

const reducer = (state: State, action: Action): State => {
  const tasks = state.tasks ?? [];
  const {lastRemoved} = state;

  switch (action.type) {
    case 'loaded':
      return {tasks: action.tasks, lastRemoved: null};
    case 'add':
      return {tasks: [action.task, ...tasks], lastRemoved: null};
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
  }
};

/** `tasks` is null until the stored list is loaded. */
export const useTasks = () => {
  const [{tasks, lastRemoved}, dispatch] = useReducer(reducer, {
    tasks: null,
    lastRemoved: null,
  });
  const [loadFailed, setLoadFailed] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const storedTasks = useRef<Task[] | null>(null);
  const writeQueue = useRef(Promise.resolve());

  // Writes run one at a time. Each write takes the newest list.
  const save = useCallback(() => {
    writeQueue.current = writeQueue.current
      .then(() =>
        AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(storedTasks.current)),
      )
      .then(
        () => setSaveFailed(false),
        error => {
          console.warn('Could not save tasks', error);
          setSaveFailed(true);
        },
      );
  }, []);

  // A failed read or a failed backup blocks the list, so no save can
  // replace stored tasks that were not read.
  const load = useCallback(async () => {
    setLoadFailed(false);
    try {
      const json = await AsyncStorage.getItem(STORAGE_KEY);
      const {tasks: loaded, isDamaged} =
        json === null ? {tasks: [], isDamaged: false} : parseTasks(json);
      if (json !== null && isDamaged) {
        await AsyncStorage.setItem(`${STORAGE_KEY}_BACKUP_${Date.now()}`, json);
      }
      storedTasks.current = loaded;
      dispatch({type: 'loaded', tasks: loaded});
    } catch (error) {
      console.warn('Could not load tasks', error);
      setLoadFailed(true);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!tasks || tasks === storedTasks.current) {
      return;
    }
    storedTasks.current = tasks;
    save();
  }, [tasks, save]);

  const addTask = useCallback(
    (task: string) => dispatch({type: 'add', task: {id: createId(), task}}),
    [],
  );
  const removeTask = useCallback(
    (id: string) => dispatch({type: 'remove', id}),
    [],
  );
  const undoRemove = useCallback(() => dispatch({type: 'undoRemove'}), []);

  return {
    tasks,
    loadFailed,
    retryLoad: load,
    addTask,
    removeTask,
    canUndoRemove: lastRemoved !== null,
    undoRemove,
    saveFailed,
    retrySave: save,
  };
};
