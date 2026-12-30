import {useCallback, useEffect, useRef, useState} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type Task = {id: string; task: string};

const STORAGE_KEY = 'TO_DO_LIST_DATA';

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

/** `tasks` is null until the stored list is loaded. */
export const useTasks = () => {
  const [tasks, setTasks] = useState<Task[] | null>(null);
  const storedTasks = useRef<Task[] | null>(null);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then(parseTasks, error => {
        console.warn('Could not load tasks', error);
        return [];
      })
      .then(loaded => {
        storedTasks.current = loaded;
        setTasks(loaded);
      });
  }, []);

  useEffect(() => {
    if (tasks === storedTasks.current) {
      return;
    }
    storedTasks.current = tasks;
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(tasks)).catch(error =>
      console.warn('Could not save tasks', error),
    );
  }, [tasks]);

  const addTask = useCallback(
    (task: string) =>
      setTasks(current => [{id: createId(), task}, ...(current ?? [])]),
    [],
  );

  const removeTask = useCallback(
    (id: string) =>
      setTasks(current => (current ?? []).filter(entry => entry.id !== id)),
    [],
  );

  return {tasks, addTask, removeTask};
};
