'use client';

import { upcomingOccurrences, REMINDER_COPY } from './tz';

/**
 * Local notification fallback.
 *
 * Server-side cron push is the primary delivery path (see /api/push). This is
 * the belt-and-braces layer: on every launch we hand the service worker the
 * next 7 days of reminder times so it can fire them locally.
 *
 * Its limits are real and worth being honest about: a service worker is
 * terminated within seconds of going idle, and iOS does not keep background
 * timers alive for web apps. A timer only survives while the worker is alive,
 * so in practice this covers reminders that fall due while the app is open or
 * shortly after. It cannot replace push for a phone in your pocket — which is
 * why the cron path exists.
 */

export interface ScheduleResult {
  scheduled: number;
  via: 'service-worker' | 'page' | 'none';
}

/** Push the next 7 days of occurrences into the service worker. */
export async function scheduleLocalNotifications(days = 7): Promise<ScheduleResult> {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
    return { scheduled: 0, via: 'none' };
  }
  if (!('Notification' in window) || Notification.permission !== 'granted') {
    return { scheduled: 0, via: 'none' };
  }

  const occurrences = upcomingOccurrences(days).map(o => ({
    slot: o.slot,
    at: o.at.getTime(),
    dateKey: o.dateKey,
    title: REMINDER_COPY[o.slot].title,
    body: REMINDER_COPY[o.slot].body,
  }));

  try {
    const reg = await navigator.serviceWorker.ready;
    if (reg.active) {
      reg.active.postMessage({ type: 'SCHEDULE_REMINDERS', occurrences });
      return { scheduled: occurrences.length, via: 'service-worker' };
    }
  } catch {
    // fall through
  }
  return { scheduled: 0, via: 'none' };
}

/** Clear any locally scheduled reminders (used when the user turns them off). */
export async function clearLocalNotifications(): Promise<void> {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;
  try {
    const reg = await navigator.serviceWorker.ready;
    reg.active?.postMessage({ type: 'CLEAR_REMINDERS' });
  } catch {
    // no-op
  }
}
