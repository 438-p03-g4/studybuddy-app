import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';

export type ActiveStudyTimer = {
  id: string;
  goal: string;
  durationSeconds: number;
  endsAt: number;
};

type StudyTimerContextValue = {
  timers: ActiveStudyTimer[];
  startTimer: (goal: string, durationMinutes: number) => void;
  cancelTimer: (id: string) => void;
};

const StudyTimerContext = createContext<StudyTimerContextValue | null>(null);

export function StudyTimerProvider({ children }: { children: ReactNode }) {
  const [timers, setTimers] = useState<ActiveStudyTimer[]>([]);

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

  const value = useMemo(
    () => ({ timers, startTimer, cancelTimer }),
    [timers, startTimer, cancelTimer],
  );

  return <StudyTimerContext.Provider value={value}>{children}</StudyTimerContext.Provider>;
}

export function useStudyTimers(): StudyTimerContextValue {
  const context = useContext(StudyTimerContext);
  if (!context) throw new Error('useStudyTimers must be used inside StudyTimerProvider');
  return context;
}
