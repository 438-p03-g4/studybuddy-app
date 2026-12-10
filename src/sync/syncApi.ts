import { authenticatedFetch } from '@/auth/authenticatedFetch';
import { isTodoItem } from '@/storage/todoStore';
import type { ActiveStudyTimer } from '@/timers/StudyTimerContext';
import type { TodoItem } from '@/types/todo';

export type SyncPayload = {
  timers: ActiveStudyTimer[];
  todos: TodoItem[];
  deletedTimerIds: string[];
  deletedTodoIds: string[];
};
export type SyncState = Omit<SyncPayload, 'deletedTimerIds' | 'deletedTodoIds'> & {
  deletedTimerIds: string[];
  deletedTodoIds: string[];
};

export class SyncError extends Error {
  constructor(message: string, readonly status: number | null) {
    super(message);
  }
}

export async function postSync(payload: SyncPayload): Promise<SyncState> {
  const response = await authenticatedFetch('/api/sync', {
    method: 'POST',
    headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!response.ok) throw new SyncError(`Sync failed with HTTP ${response.status}.`, response.status);
  const body: unknown = await response.json();
  const data = body && typeof body === 'object' ? body as Record<string, unknown> : {};
  return {
    timers: list(data.timers).filter(isTimer),
    todos: list(data.todos).filter(isTodoItem),
    deletedTimerIds: stringList(data.deletedTimerIds),
    deletedTodoIds: stringList(data.deletedTodoIds),
  };
}

function isTimer(value: unknown): value is ActiveStudyTimer {
  if (!value || typeof value !== 'object') return false;
  const item = value as Record<string, unknown>;
  return typeof item.id === 'string' && typeof item.goal === 'string'
    && typeof item.durationSeconds === 'number' && typeof item.endsAt === 'number';
}
function list(value: unknown): unknown[] { return Array.isArray(value) ? value : []; }
function stringList(value: unknown): string[] { return list(value).filter((item): item is string => typeof item === 'string'); }
