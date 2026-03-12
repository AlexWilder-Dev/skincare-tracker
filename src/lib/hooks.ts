'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  getAllSteps, saveStep, deleteStep as dbDeleteStep,
  getCompletionsForDate, toggleCompletion as dbToggle, getCompletionsRange,
  getAllCheckIns, saveCheckIn, deleteCheckIn as dbDeleteCheckIn,
  getAppState, setAppState,
} from './db';
import type { RoutineStep, CompletionRecord, CheckIn, Phase, AppState } from './types';
import { DEFAULT_STEPS } from './defaults';
import { todayKey, lastNDates, dateStr } from './utils';

// ── App State ──────────────────────────────────────────────────────────────

export function useAppState() {
  const [state, setState] = useState<AppState | null>(null);

  useEffect(() => {
    getAppState().then(setState);
  }, []);

  const update = useCallback(async (patch: Partial<AppState>) => {
    await setAppState(patch);
    setState(prev => ({ onboardingComplete: false, ...prev, ...patch }));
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
    setSteps(prev => prev.map(s => s.id === step.id ? step : s));
  }, []);

  const removeStep = useCallback(async (id: string) => {
    await dbDeleteStep(id);
    setSteps(prev => prev.filter(s => s.id !== id));
  }, []);

  const morningSteps = steps.filter(s => s.phase === 'morning').sort((a, b) => a.order - b.order);
  const eveningSteps = steps.filter(s => s.phase === 'evening').sort((a, b) => a.order - b.order);

  return { steps, morningSteps, eveningSteps, loading, addStep, updateStep, removeStep };
}

// ── Completions ────────────────────────────────────────────────────────────

export function useCompletions(date: string, phase: Phase) {
  const [completions, setCompletions] = useState<CompletionRecord[]>([]);

  const load = useCallback(async () => {
    const all = await getCompletionsForDate(date);
    setCompletions(all.filter(c => c.phase === phase));
  }, [date, phase]);

  useEffect(() => { load(); }, [load]);

  const toggle = useCallback(async (stepId: string) => {
    await dbToggle(stepId, phase, date);
    await load();
  }, [date, phase, load]);

  const isCompleted = useCallback((stepId: string) => {
    return completions.some(c => c.stepId === stepId);
  }, [completions]);

  return { completions, toggle, isCompleted };
}

// ── Streak & Stats ─────────────────────────────────────────────────────────

export function useStats() {
  const [streak, setStreak] = useState(0);
  const [weekCount, setWeekCount] = useState(0);

  useEffect(() => {
    async function calc() {
      const dates = lastNDates(30);
      const start = dates[0];
      const end = dates[dates.length - 1];
      const completions = await getCompletionsRange(start, end);

      // Map date → set of stepIds done
      const byDate: Record<string, Set<string>> = {};
      for (const c of completions) {
        if (!byDate[c.date]) byDate[c.date] = new Set();
        byDate[c.date].add(c.stepId);
      }

      // Streak: consecutive days going back where ≥1 step was done
      let s = 0;
      const today = todayKey();
      let d = new Date();
      while (true) {
        const k = dateStr(d);
        if (k > today) { d.setDate(d.getDate() - 1); continue; }
        const done = byDate[k];
        if (done && done.size > 0) {
          s++;
          d.setDate(d.getDate() - 1);
        } else {
          // Today is allowed to be 0 without breaking streak (user hasn't done it yet)
          if (k === today) { d.setDate(d.getDate() - 1); continue; }
          break;
        }
      }
      setStreak(s);

      // Week count: days in last 7 with ≥1 completion
      let wc = 0;
      const last7 = lastNDates(7);
      for (const dk of last7) {
        if (byDate[dk] && byDate[dk].size > 0) wc++;
      }
      setWeekCount(wc);
    }
    calc();
  }, []);

  return { streak, weekCount };
}

// ── Check-ins ──────────────────────────────────────────────────────────────

export function useCheckIns() {
  const [checkIns, setCheckIns] = useState<CheckIn[]>([]);

  const load = useCallback(async () => {
    setCheckIns(await getAllCheckIns());
  }, []);

  useEffect(() => { load(); }, [load]);

  const save = useCallback(async (ci: CheckIn) => {
    await saveCheckIn(ci);
    await load();
  }, [load]);

  const remove = useCallback(async (id: string) => {
    await dbDeleteCheckIn(id);
    setCheckIns(prev => prev.filter(c => c.id !== id));
  }, []);

  return { checkIns, save, remove };
}
