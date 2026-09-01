import { daysBetween, todayKey, addDays } from './utils';
import type { AppState, RoutineStep } from './types';

/** Day the retinol step unlocks (1-indexed from the routine start date). */
export const RETINOL_UNLOCK_DAY = 15;
/** Day the one-time GP / Skinoren prompt appears. */
export const GP_PROMPT_DAY = 28;
/** Photo check-ins are prompted on this cadence from the start date. */
export const CHECKIN_INTERVAL_DAYS = 7;

export interface Milestone {
  id: string;
  day: number;
  title: string;
  body: string;
  /** 'unlock' shows a celebratory banner, 'prompt' is the dismissible GP nudge. */
  kind: 'unlock' | 'prompt';
}

export const MILESTONES: Milestone[] = [
  {
    id: 'retinol-day-15',
    day: RETINOL_UNLOCK_DAY,
    title: 'Retinol unlocked',
    body: 'Your skin has had two weeks to settle. Retinol 0.2% joins the evening routine on Tuesdays and Fridays.',
    kind: 'unlock',
  },
  {
    id: 'gp-skinoren-day-28',
    day: GP_PROMPT_DAY,
    title: 'Worth a GP appointment',
    body: 'You are four weeks in. Consider asking your GP about Skinoren — prescription azelaic acid 20%, twice the strength of the over-the-counter 10%.',
    kind: 'prompt',
  },
];

/**
 * Day number within the guided timeline. Day 1 is the start date itself.
 * Returns null when no start date is set, and a value <= 0 when the start
 * date is in the future.
 */
export function dayNumber(startDate: string | null, today = todayKey()): number | null {
  if (!startDate) return null;
  return daysBetween(startDate, today) + 1;
}

/** Day number, clamped to at least 1, for display purposes. */
export function displayDay(startDate: string | null, today = todayKey()): number {
  const d = dayNumber(startDate, today);
  return d === null ? 1 : Math.max(1, d);
}

/**
 * Whether a step is unlocked today.
 * A step with no `unlockDay` is always unlocked. Minoxidil steps are gated by
 * their own independent start date rather than the skincare timeline.
 */
export function isStepUnlocked(step: RoutineStep, state: AppState, today = todayKey()): boolean {
  if (!step.unlockDay || step.unlockDay <= 1) return true;
  const start = step.timeline === 'minoxidil' ? state.minoxidilStartDate : state.routineStartDate;
  const day = dayNumber(start, today);
  if (day === null) return false;
  return day >= step.unlockDay;
}

/** Days until a locked step unlocks. Returns 0 if already unlocked. */
export function daysUntilUnlock(step: RoutineStep, state: AppState, today = todayKey()): number {
  if (!step.unlockDay || step.unlockDay <= 1) return 0;
  const start = step.timeline === 'minoxidil' ? state.minoxidilStartDate : state.routineStartDate;
  const day = dayNumber(start, today);
  if (day === null) return step.unlockDay - 1;
  return Math.max(0, step.unlockDay - day);
}

/** Milestones whose day has been reached. */
export function reachedMilestones(state: AppState, today = todayKey()): Milestone[] {
  const day = dayNumber(state.routineStartDate, today);
  if (day === null) return [];
  return MILESTONES.filter(m => day >= m.day);
}

/**
 * The single milestone banner to show right now, if any.
 *
 * Opening the app after a long gap can cross several milestones at once; we
 * surface the most recent unseen one rather than stacking banners. The GP
 * prompt has its own dismissal flag so it can be shown once and never again.
 */
export function pendingMilestone(state: AppState, today = todayKey()): Milestone | null {
  const reached = reachedMilestones(state, today);
  const unseen = reached.filter(m => {
    if (m.kind === 'prompt') return !state.gpPromptDismissed;
    return !state.seenMilestones.includes(m.id);
  });
  if (unseen.length === 0) return null;
  // Most recent milestone first.
  return unseen.sort((a, b) => b.day - a.day)[0];
}

/**
 * Milestone ids that should no longer count as "seen".
 *
 * If the start date is moved forward, a milestone that had already fired can
 * become locked again. Clearing its seen flag lets the banner reappear when it
 * unlocks a second time, instead of being silently swallowed.
 */
export function staleSeenMilestones(state: AppState, today = todayKey()): string[] {
  const reachedIds = new Set(reachedMilestones(state, today).map(m => m.id));
  return state.seenMilestones.filter(id => !reachedIds.has(id));
}

/** True when the day-28 GP prompt should be shown. */
export function shouldShowGpPrompt(state: AppState, today = todayKey()): boolean {
  const day = dayNumber(state.routineStartDate, today);
  return day !== null && day >= GP_PROMPT_DAY && !state.gpPromptDismissed;
}

// ── Weekly photo check-ins ─────────────────────────────────────────────────

export interface CheckInDue {
  due: boolean;
  /** Which check-in number this is (1 = first weekly check-in, at day 8). */
  weekNumber: number;
  /** Date key the next check-in falls due. */
  nextDue: string | null;
}

/**
 * Photo check-ins are prompted every 7 days from the start date.
 *
 * `lastCheckInDate` is the local date key of the most recent check-in. The
 * prompt is due when a full 7-day window has elapsed since the later of the
 * start date and the last check-in — so a long absence produces one prompt,
 * not a backlog of them.
 */
export function checkInStatus(
  state: AppState,
  lastCheckInDate: string | null,
  today = todayKey()
): CheckInDue {
  const start = state.routineStartDate;
  if (!start) return { due: false, weekNumber: 0, nextDue: null };

  const anchor = lastCheckInDate && lastCheckInDate > start ? lastCheckInDate : start;
  const since = daysBetween(anchor, today);
  const day = dayNumber(start, today) ?? 0;
  const weekNumber = Math.max(1, Math.floor((day - 1) / CHECKIN_INTERVAL_DAYS));

  if (since >= CHECKIN_INTERVAL_DAYS) {
    // Dismissing the banner suppresses it for the rest of the day only.
    const dismissedToday = state.lastCheckInPromptDismissed === today;
    return { due: !dismissedToday, weekNumber, nextDue: today };
  }
  return {
    due: false,
    weekNumber,
    nextDue: addDays(anchor, CHECKIN_INTERVAL_DAYS),
  };
}

/** Next upcoming milestone, for the progress dashboard. */
export function nextMilestone(state: AppState, today = todayKey()): { milestone: Milestone; inDays: number } | null {
  const day = dayNumber(state.routineStartDate, today);
  if (day === null) return null;
  const upcoming = MILESTONES.filter(m => m.day > day).sort((a, b) => a.day - b.day)[0];
  if (!upcoming) return null;
  return { milestone: upcoming, inDays: upcoming.day - day };
}
