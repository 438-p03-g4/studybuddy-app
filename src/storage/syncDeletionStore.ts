import AsyncStorage from '@react-native-async-storage/async-storage';

export type PendingSyncDeletions = { timers: string[]; todos: string[] };
const keyFor = (userKey: string) => `studybuddy.sync-deletions.v1.${userKey}`;

export async function loadSyncDeletions(userKey: string): Promise<PendingSyncDeletions> {
  const value = await AsyncStorage.getItem(keyFor(userKey));
  if (!value) return { timers: [], todos: [] };
  try {
    const parsed: unknown = JSON.parse(value);
    if (!parsed || typeof parsed !== 'object') return { timers: [], todos: [] };
    const data = parsed as Record<string, unknown>;
    return {
      timers: Array.isArray(data.timers) ? data.timers.filter((id): id is string => typeof id === 'string') : [],
      todos: Array.isArray(data.todos) ? data.todos.filter((id): id is string => typeof id === 'string') : [],
    };
  } catch {
    return { timers: [], todos: [] };
  }
}

export async function queueSyncDeletion(userKey: string, type: 'timer' | 'todo', id: string): Promise<void> {
  const current = await loadSyncDeletions(userKey);
  const target = type === 'timer' ? current.timers : current.todos;
  if (!target.includes(id)) target.push(id);
  await AsyncStorage.setItem(keyFor(userKey), JSON.stringify(current));
}

export async function acknowledgeSyncDeletions(
  userKey: string,
  acknowledged: PendingSyncDeletions,
): Promise<void> {
  const current = await loadSyncDeletions(userKey);
  const timers = new Set(acknowledged.timers);
  const todos = new Set(acknowledged.todos);
  const remaining = {
    timers: current.timers.filter((id) => !timers.has(id)),
    todos: current.todos.filter((id) => !todos.has(id)),
  };
  if (remaining.timers.length === 0 && remaining.todos.length === 0) {
    await AsyncStorage.removeItem(keyFor(userKey));
  } else {
    await AsyncStorage.setItem(keyFor(userKey), JSON.stringify(remaining));
  }
}
