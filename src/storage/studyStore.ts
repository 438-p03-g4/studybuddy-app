import AsyncStorage from '@react-native-async-storage/async-storage';
import type { ActiveStudyTimer } from '@/timers/StudyTimerContext';

const timersKey = (userId: number) => `studybuddy.active-timers.v1.${userId}`;

function isActiveStudyTimer(value: unknown): value is ActiveStudyTimer {
  if (typeof value !== 'object' || value === null) return false;
  const timer = value as Partial<ActiveStudyTimer>;
  return (
    typeof timer.id === 'string' &&
    typeof timer.goal === 'string' &&
    typeof timer.durationSeconds === 'number' &&
    Number.isFinite(timer.durationSeconds) &&
    timer.durationSeconds > 0 &&
    typeof timer.endsAt === 'number' &&
    Number.isFinite(timer.endsAt)
  );
}

/** Load only timers that have not expired; expired timers are not logged as sessions. */
export async function loadStudyTimers(userId: number): Promise<ActiveStudyTimer[]> {
  const stored = await AsyncStorage.getItem(timersKey(userId));
  if (!stored) return [];

  try {
    const parsed: unknown = JSON.parse(stored);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isActiveStudyTimer).filter((timer) => timer.endsAt > Date.now());
  } catch {
    return [];
  }
}

/** Persist the signed-in user's active timers on this device. */
export async function saveStudyTimers(
  userId: number,
  timers: ActiveStudyTimer[],
): Promise<void> {
  const activeTimers = timers.filter((timer) => timer.endsAt > Date.now());
  const key = timersKey(userId);
  if (activeTimers.length === 0) {
    await AsyncStorage.removeItem(key);
    return;
  }
  await AsyncStorage.setItem(key, JSON.stringify(activeTimers));
}

/** Remove this user's saved timers when they explicitly log out. */
export async function clearStudyTimers(userId: number): Promise<void> {
  await AsyncStorage.removeItem(timersKey(userId));
}
