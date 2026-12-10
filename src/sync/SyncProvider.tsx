import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { Platform } from 'react-native';
import { useCurrentUser } from '@/auth/AuthContext';
import { DEV_AUTH_BYPASS_ENABLED } from '@/auth/devBypass';
import { loadTodos, saveTodos } from '@/storage/todoStore';
import { acknowledgeSyncDeletions, loadSyncDeletions, queueSyncDeletion } from '@/storage/syncDeletionStore';
import { postSync, SyncError } from '@/sync/syncApi';
import { useStudyTimers } from '@/timers/StudyTimerContext';
import type { TodoItem } from '@/types/todo';

const SyncContext = createContext({
  requestSync: () => {},
  deleteTimer: async (_id: string) => {},
  deleteTodo: async (_id: string) => {},
  syncVersion: 0,
});

export function SyncProvider({ children }: { children: ReactNode }) {
  const user = useCurrentUser();
  const userKey = user ? String(user.id) : null;
  const { timers, isLoaded, mergeRemoteTimers } = useStudyTimers();
  const enabled = userKey !== null && isLoaded && !DEV_AUTH_BYPASS_ENABLED;
  const latestTimers = useRef(timers);
  latestTimers.current = timers;
  const busy = useRef(false);
  const again = useRef(false);
  const retryCount = useRef(0);
  const retryTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const firstSyncFor = useRef<string | null>(null);
  const [syncVersion, setSyncVersion] = useState(0);

  const runSync = useCallback(async () => {
    if (!enabled || userKey === null) return;
    if (busy.current) { again.current = true; return; }
    busy.current = true;
    if (retryTimer.current) clearTimeout(retryTimer.current);
    retryTimer.current = null;
    try {
      do {
        again.current = false;
        const [localTodos, pending] = await Promise.all([
          loadTodos(userKey), loadSyncDeletions(userKey),
        ]);
        const remote = await postSync({
          timers: latestTimers.current,
          todos: localTodos,
          deletedTimerIds: pending.timers,
          deletedTodoIds: pending.todos,
        });
        await acknowledgeSyncDeletions(userKey, pending);
        mergeRemoteTimers(remote.timers, remote.deletedTimerIds);
        const deletedTodos = new Set(remote.deletedTodoIds);
        // Re-read after the request so a todo created while it was in flight is retained.
        const currentTodos = await loadTodos(userKey);
        const known = new Set(currentTodos.map((todo) => todo.id));
        const mergedTodos: TodoItem[] = [
          ...currentTodos.filter((todo) => !deletedTodos.has(todo.id)),
          ...remote.todos.filter((todo) => !known.has(todo.id) && !deletedTodos.has(todo.id)),
        ];
        if (JSON.stringify(mergedTodos) !== JSON.stringify(currentTodos)) {
          await saveTodos(userKey, mergedTodos);
          setSyncVersion((version) => version + 1);
        }
        retryCount.current = 0;
      } while (again.current);
    } catch (error) {
      if (!(error instanceof SyncError && error.status === 401)) {
        const delay = Math.min(15_000 * 2 ** retryCount.current, 300_000);
        retryCount.current += 1;
        retryTimer.current = setTimeout(() => { void runSync(); }, delay);
      }
    } finally {
      busy.current = false;
    }
  }, [enabled, userKey, mergeRemoteTimers]);

  const requestSync = useCallback(() => { void runSync(); }, [runSync]);
  const deleteTimer = useCallback(async (id: string) => {
    if (!userKey) return;
    await queueSyncDeletion(userKey, 'timer', id);
    void runSync();
  }, [userKey, runSync]);
  const deleteTodo = useCallback(async (id: string) => {
    if (!userKey) return;
    await queueSyncDeletion(userKey, 'todo', id);
    void runSync();
  }, [userKey, runSync]);

  useEffect(() => {
    if (!enabled) { firstSyncFor.current = null; return; }
    if (firstSyncFor.current !== userKey) {
      firstSyncFor.current = userKey;
      void runSync();
      return;
    }
    const timeout = setTimeout(() => { void runSync(); }, 1200);
    return () => clearTimeout(timeout);
  }, [enabled, userKey, timers, runSync]);

  useEffect(() => {
    if (!enabled || Platform.OS !== 'web' || typeof document === 'undefined') return;
    const onVisible = () => { if (document.visibilityState === 'visible') void runSync(); };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [enabled, runSync]);

  useEffect(() => () => { if (retryTimer.current) clearTimeout(retryTimer.current); }, [userKey]);

  const value = useMemo(() => ({ requestSync, deleteTimer, deleteTodo, syncVersion }),
    [requestSync, deleteTimer, deleteTodo, syncVersion]);
  return <SyncContext.Provider value={value}>{children}</SyncContext.Provider>;
}

export function useSync() { return useContext(SyncContext); }
