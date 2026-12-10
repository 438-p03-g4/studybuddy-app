import AsyncStorage from '@react-native-async-storage/async-storage';
import type { TodoItem } from '@/types/todo';

const LEGACY_TODO_STORAGE_KEY = 'studybuddy.todos';
const todoStorageKey = (userKey: string) => `studybuddy.todos.v2.${userKey}`;

export async function loadTodos(userKey: string): Promise<TodoItem[]> {
  const stored = await AsyncStorage.getItem(todoStorageKey(userKey));
  if (stored !== null) return parseTodos(stored);
  const legacy = await AsyncStorage.getItem(LEGACY_TODO_STORAGE_KEY);
  if (legacy === null) return [];
  const todos = parseTodos(legacy);
  await AsyncStorage.setItem(todoStorageKey(userKey), JSON.stringify(todos));
  await AsyncStorage.removeItem(LEGACY_TODO_STORAGE_KEY);
  return todos;
}

function parseTodos(stored: string): TodoItem[] {
  try {
    const parsed: unknown = JSON.parse(stored);
    return Array.isArray(parsed) ? parsed.filter(isTodoItem) : [];
  } catch {
    return [];
  }
}

export async function saveTodos(userKey: string, todos: TodoItem[]): Promise<void> {
  await AsyncStorage.setItem(todoStorageKey(userKey), JSON.stringify(todos));
}

export async function removeTodo(userKey: string, todoId: string): Promise<void> {
  const todos = await loadTodos(userKey);
  await saveTodos(userKey, todos.filter((todo) => todo.id !== todoId));
}

export function isTodoItem(value: unknown): value is TodoItem {
  if (!value || typeof value !== 'object') return false;
  const item = value as Record<string, unknown>;
  return (
    typeof item.id === 'string' &&
    typeof item.title === 'string' &&
    typeof item.tag === 'string'
  );
}

export function createTodo(title: string, tag: string): TodoItem {
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
    title,
    tag,
  };
}
