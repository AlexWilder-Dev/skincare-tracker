'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  getAllSteps, saveStep, deleteStep as dbDeleteStep,
  getCompletionsForDate, toggleCompletion as dbToggle, getCompletionsRange,
  getAllCheckIns, saveCheckIn, deleteCheckIn as dbDeleteCheckIn,
  getAppState, setAppState, getAllPhotos,
} from './db';
import type {
  RoutineStep, CompletionRecord, CheckIn, Phase, AppState, PhotoRecord,
} from './types';
import { DEFAULT_APP_STATE } from './types';
import { DEFAULT_STEPS } from './defaults';
import { todayKey, lastNDates, dateStr, daysBetween } from './utils';
import { isStepUnlocked, staleSeenMilestones } from './timeline';

// ── App state ──────────────────────────────────────────────────────────────

export function useAppState() {
  const [state, setState] = useState<AppState | null>(null);

  useEffect(() => {
    let cancelled = false;
    getAppState().then(loaded => {
      if (cancelled) return;
      // If the start date moved forward, a milestone that already fired can be
      // in the future again. Drop its seen flag so it can announce itself when
      // it unlocks a second time.
      const stale = staleSeenMilestones(loaded);
      if (stale.length > 0) {
        const cleaned = loaded.seenMilestones.filter(id => !stale.includes(id));
        setAppState({ seenMilestones: cleaned }).then(next => {
          if (!cancelled) setState(next);
        });
      } else {
        setState(loaded);
      }
    });
    return () => { cancelled = true; };
  }, []);

  const update = useCallback(async (patch: Partial<AppState>) => {
    const next = await setAppState(patch);
    setState(next);
    return next;
  }, []);

  return { state, updateState: update };
}

// ── Steps ──────────────────────────────────────────────────────────────────

export function useSteps() {
  const [steps, setSteps] = useState<RoutineStep[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const all = await getAllSteps();
    if (all.length === 0) {
      for (const s of DEFAULT_STEPS) await saveStep(s);
      setSteps([...DEFAULT_STEPS]);
    } else {
      setSteps(all.sort((a, b) => a.order - b.order));
    }
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const addStep = useCallback(async (step: RoutineStep) => {
    await saveStep(step);
    setSteps(prev => [...prev, step].sort((a, b) => a.order - b.order));
  }, []);

  const updateStep = useCallback(async (step: RoutineStep) => {
    await saveStep(step);
    setSteps(prev => prev.map(s => (s.id === step.id ? step : s)));
  }, []);

  const removeStep = useCallback(async (id: string) => {
    await dbDeleteStep(id);
    setSteps(prev => prev.filter(s => s.id !== id));
  }, []);

  const byPhase = useCallback(
    (phase: Phase) => steps.filter(s => s.phase === phase).sort((a, b) => a.order - b.order),
    [steps]
  );

  return {
    steps,
    morningSteps: byPhase('morning'),
    eveningSteps: byPhase('evening'),
    bodySteps: byPhase('body'),
    minoxidilSteps: byPhase('minoxidil'),
    loading, addStep, updateStep, removeStep, byPhase,
  };
}

// ── Completions ────────────────────────────────────────────────────────────

/** Completions for one date across every phase. */
export function useDayCompletions(date: string) {
  const [completions, setCompletions] = useState<CompletionRecord[]>([]);
  const [version, setVersion] = useState(0);

  const load = useCallback(async () => {
    setCompletions(await getCompletionsForDate(date));
  }, [date]);

  useEffect(() => { load(); }, [load, version]);

  const toggle = useCallback(
    async (stepId: string, phase: Phase) => {
      await dbToggle(stepId, phase, date);
      await load();
      setVersion(v => v + 1);
    },
    [date, load]
  );

  const isCompleted = useCallback(
    (stepId: string, phase: Phase) =>
      completions.some(c => c.stepId === stepId && c.phase === phase),
    [completions]
  );

  return { completions, toggle, isCompleted, refresh: load, version };
}

// ── Stats ──────────────────────────────────────────────────────────────────

export interface Stats {
  streak: number;
  weekCount: number;
  weekPct: number;
  allTimePct: number;
  totalDaysTracked: number;
}

/**
 * Streak and completion rates.
 *
 * "Completion" for a day means every step that was both due and unlocked that
 * day was ticked. Locked steps are excluded so the timeline never penalises
 * the user for a product they have not unlocked yet.
 */
export function useStats(steps: RoutineStep[], state: AppState | null, refreshKey = 0): Stats {
  const [stats, setStats] = useState<Stats>({
    streak: 0, weekCount: 0, weekPct: 0, allTimePct: 0, totalDaysTracked: 0,
  });

  useEffect(() => {
    let cancelled = false;
    if (!state || steps.length === 0) return;

    async function calc() {
      const appState = state as AppState;
      const start = appState.routineStartDate ?? todayKey();
      const today = todayKey();
      const spanDays = Math.max(1, Math.min(365, daysBetween(start, today) + 1));

      const rangeStart = spanDays >= 365 ? lastNDates(365)[0] : start;
      const completions = await getCompletionsRange(rangeStart, today);
      if (cancelled) return;

      const done: Record<string, Set<string>> = {};
      for (const c of completions) {
        const key = c.date;
        if (!done[key]) done[key] = new Set();
        done[key].add(`${c.stepId}|${c.phase}`);
      }

      // Steps that count towards a day's completion: face routine only.
      const faceSteps = steps.filter(s => s.phase === 'morning' || s.phase === 'evening');

      const dueOn = (dateKey: string) => {
        const d = new Date(dateKey + 'T12:00:00');
        const day = d.getDay();
        return faceSteps.filter(s => {
          if (!isStepUnlocked(s, appState, dateKey)) return false;
          switch (s.freq) {
            case '2x-week': return day === 2 || day === 5;
            case '3x-week': return day === 1 || day === 3 || day === 6;
            case 'weekly':  return day === 1;
            default:        return true;
          }
        });
      };

      const dayPct = (dateKey: string) => {
        const due = dueOn(dateKey);
        if (due.length === 0) return null;
        const set = done[dateKey] ?? new Set();
        const hit = due.filter(s => set.has(`${s.id}|${s.phase}`)).length;
        return hit / due.length;
      };

      // Streak: consecutive days back from today with at least one tick.
      // Today is allowed to be empty without breaking it.
      let streak = 0;
      const cursor = new Date();
      for (let i = 0; i < 400; i++) {
        const key = dateStr(cursor);
        if (key < start) break;
        const set = done[key];
        if (set && set.size > 0) {
          streak++;
        } else if (key !== today) {
          break;
        }
        cursor.setDate(cursor.getDate() - 1);
      }

      // This week.
      const last7 = lastNDates(7);
      let weekCount = 0;
      let weekSum = 0;
      let weekDays = 0;
      for (const key of last7) {
        if (key < start) continue;
        const set = done[key];
        if (set && set.size > 0) weekCount++;
        const pct = dayPct(key);
        if (pct !== null) { weekSum += pct; weekDays++; }
      }

      // All time, from the start date to today.
      let allSum = 0;
      let allDays = 0;
      const cursorAll = new Date(start + 'T12:00:00');
      const end = new Date(today + 'T12:00:00');
      while (cursorAll <= end && allDays < 366) {
        const key = dateStr(cursorAll);
        const pct = dayPct(key);
        if (pct !== null) { allSum += pct; allDays++; }
        cursorAll.setDate(cursorAll.getDate() + 1);
      }

      if (cancelled) return;
      setStats({
        streak,
        weekCount,
        weekPct: weekDays ? Math.round((weekSum / weekDays) * 100) : 0,
        allTimePct: allDays ? Math.round((allSum / allDays) * 100) : 0,
        totalDaysTracked: allDays,
      });
    }

    calc();
    return () => { cancelled = true; };
  }, [steps, state, refreshKey]);

  return stats;
}

// ── Check-ins ──────────────────────────────────────────────────────────────

export function useCheckIns() {
  const [checkIns, setCheckIns] = useState<CheckIn[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setCheckIns(await getAllCheckIns());
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const save = useCallback(async (ci: CheckIn) => {
    await saveCheckIn(ci);
    await load();
  }, [load]);

  const remove = useCallback(async (id: string) => {
    await dbDeleteCheckIn(id);
    await load();
  }, [load]);

  /** Local date key of the most recent check-in, or null. */
  const lastCheckInDate = useMemo(() => {
    if (checkIns.length === 0) return null;
    return checkIns[0].date.slice(0, 10);
  }, [checkIns]);

  return { checkIns, loading, save, remove, lastCheckInDate, refresh: load };
}

// ── Photos ─────────────────────────────────────────────────────────────────

export function usePhotos(refreshKey = 0) {
  const [photos, setPhotos] = useState<PhotoRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setPhotos(await getAllPhotos());
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load, refreshKey]);

  return { photos, loading, refresh: load };
}

export { DEFAULT_APP_STATE };
