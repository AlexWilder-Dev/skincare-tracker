import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import type { Freq, Phase } from './types';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// ── Dates ──────────────────────────────────────────────────────────────────
// All day keys are LOCAL dates. Using toISOString() here would be a bug: the
// UK is UTC+1 during BST, so between midnight and 01:00 local the UTC date is
// still yesterday and the day would be attributed to the wrong date.

export function dateStr(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function todayKey(): string {
  return dateStr(new Date());
}

/** Parse a YYYY-MM-DD key as a local midnight Date. */
export function parseDateKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
}

/** Whole days from `fromKey` to `toKey`. Negative if `toKey` is earlier. */
export function daysBetween(fromKey: string, toKey: string): number {
  const a = parseDateKey(fromKey).getTime();
  const b = parseDateKey(toKey).getTime();
  return Math.round((b - a) / 86_400_000);
}

export function addDays(key: string, n: number): string {
  const d = parseDateKey(key);
  d.setDate(d.getDate() + n);
  return dateStr(d);
}

/** Get last N dates as YYYY-MM-DD strings, oldest first. */
export function lastNDates(n: number): string[] {
  const result: string[] = [];
  const today = new Date();
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    result.push(dateStr(d));
  }
  return result;
}

// ── Display ────────────────────────────────────────────────────────────────

export function getDefaultPhase(): Phase {
  return new Date().getHours() >= 17 ? 'evening' : 'morning';
}

export function getGreeting(): string {
  const h = new Date().getHours();
  return h < 12 ? 'morning' : h < 17 ? 'afternoon' : 'evening';
}

export function getTodayLabel(): string {
  return new Date().toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
}

export function formatHistoryDate(isoStr: string): string {
  return new Date(isoStr).toLocaleDateString('en-GB', {
    weekday: 'short', day: 'numeric', month: 'short', year: 'numeric',
  });
}

export function formatChartDate(isoStr: string): string {
  return new Date(isoStr).toLocaleDateString('en-GB', {
    day: 'numeric', month: 'short',
  });
}

export function formatDayKey(key: string): string {
  return parseDateKey(key).toLocaleDateString('en-GB', {
    day: 'numeric', month: 'short', year: 'numeric',
  });
}

// ── Frequency ──────────────────────────────────────────────────────────────

/** Whether a step's cadence makes it due today (ignores timeline locking). */
export function isStepActiveToday(freq: Freq, d?: Date): boolean {
  const day = (d ?? new Date()).getDay(); // 0=Sun
  switch (freq) {
    case 'daily':        return true;
    case 'twice-daily':  return true;
    case 'as-needed':    return true;
    case '2x-week':      return day === 2 || day === 5; // Tue, Fri
    case '3x-week':      return day === 1 || day === 3 || day === 6; // Mon, Wed, Sat
    case 'weekly':       return day === 1; // Monday
    default:             return true;
  }
}

export function freqLabel(freq: Freq): string {
  switch (freq) {
    case 'daily':       return 'Daily';
    case 'twice-daily': return 'Twice daily';
    case 'as-needed':   return 'As needed';
    case '2x-week':     return 'Tue & Fri';
    case '3x-week':     return '3x week';
    case 'weekly':      return 'Weekly';
    default:            return 'Daily';
  }
}

/** Pill classes for metric values (lower-better vs higher-better). */
export function pillClass(value: number, lowerBetter = false): string {
  const v = lowerBetter ? 11 - value : value;
  if (v >= 7) return 'pill-good';
  if (v >= 4) return 'pill-mid';
  return 'pill-bad';
}

export function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function downloadJSON(content: string, filename: string) {
  downloadBlob(new Blob([content], { type: 'application/json' }), filename);
}

export function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(0)} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
}
