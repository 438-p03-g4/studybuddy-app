import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { useCurrentUser } from '@/auth/AuthContext';
import { clearStudyTimers, loadStudyTimers, saveStudyTimers } from '@/storage/studyStore';

export type ActiveStudyTimer = {
  id: string;
  goal: string;
  durationSeconds: number;
  endsAt: number;
};

type StudyTimerContextValue = {
  timers: ActiveStudyTimer[];
  isLoaded: boolean;
  startTimer: (goal: string, durationMinutes: number) => void;
  cancelTimer: (id: string) => void;
  clearTimers: () => Promise<void>;
  mergeRemoteTimers: (remoteTimers: ActiveStudyTimer[], deletedIds: string[]) => void;
};

const StudyTimerContext = createContext<StudyTimerContextValue | null>(null);

export function StudyTimerProvider({ children }: { children: ReactNode }) {
  const user = useCurrentUser();
  const userId = user?.id ?? null;
  const [timers, setTimers] = useState<ActiveStudyTimer[]>([]);
  const [loadedUserId, setLoadedUserId] = useState<number | null>(null);
  const isLoaded = userId === null || loadedUserId === userId;

  useEffect(() => {
    let active = true;
    setTimers([]);
    setLoadedUserId(null);

    if (userId === null) return () => { active = false; };

    void loadStudyTimers(userId)
      .then((savedTimers) => {
        if (!active) return;
        setTimers((currentTimers) => {
          const savedIds = new Set(savedTimers.map((timer) => timer.id));
          return [
            ...savedTimers,
            ...currentTimers.filter((timer) => !savedIds.has(timer.id)),
          ];
        });
        setLoadedUserId(userId);
      })
      .catch(() => {
        if (!active) return;
        setTimers([]);
        setLoadedUserId(userId);
      });

    return () => {
      active = false;
    };
  }, [userId]);

  useEffect(() => {
    if (userId === null || loadedUserId !== userId) return;
    void saveStudyTimers(userId, timers);
  }, [userId, loadedUserId, timers]);

  useEffect(() => {
    const interval = setInterval(() => {
      const now = Date.now();
      setTimers((current) => {
        const active = current.filter((timer) => timer.endsAt > now);
        return active.length === current.length ? current : active;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  const startTimer = useCallback((goal: string, durationMinutes: number) => {
    const durationSeconds = durationMinutes * 60;
    const endsAt = Date.now() + durationSeconds * 1000;
    setTimers((current) => [
      ...current,
      {
        id: `${endsAt}-${Math.random().toString(36).slice(2, 8)}`,
        goal: goal.trim(),
        durationSeconds,
        endsAt,
      },
    ]);
  }, []);

  const cancelTimer = useCallback((id: string) => {
    setTimers((current) => current.filter((timer) => timer.id !== id));
  }, []);

  const clearTimers = useCallback(async () => {
    setTimers([]);
    if (userId !== null) await clearStudyTimers(userId);
  }, [userId]);

  const mergeRemoteTimers = useCallback((remoteTimers: ActiveStudyTimer[], deletedIds: string[]) => {
    const deleted = new Set(deletedIds);
    const now = Date.now();
    setTimers((current) => {
      const combined = new Map<string, ActiveStudyTimer>();
      for (const timer of current) if (!deleted.has(timer.id) && timer.endsAt > now) combined.set(timer.id, timer);
      for (const timer of remoteTimers) {
        if (!deleted.has(timer.id) && timer.endsAt > now && !combined.has(timer.id)) combined.set(timer.id, timer);
      }
      const next = [...combined.values()];
      return next.length === current.length && next.every((timer, index) => timer === current[index])
        ? current : next;
    });
  }, []);

  const value = useMemo(
    () => ({ timers, isLoaded, startTimer, cancelTimer, clearTimers, mergeRemoteTimers }),
    [timers, isLoaded, startTimer, cancelTimer, clearTimers, mergeRemoteTimers],
  );

  return <StudyTimerContext.Provider value={value}>{children}</StudyTimerContext.Provider>;
}

export function useStudyTimers(): StudyTimerContextValue {
  const context = useContext(StudyTimerContext);
  if (!context) throw new Error('useStudyTimers must be used inside StudyTimerProvider');
  return context;
}
