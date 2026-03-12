import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import type { Freq, Phase } from './types';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function todayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

export function dateStr(date: Date): string {
  return date.toISOString().slice(0, 10);
}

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
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatChartDate(isoStr: string): string {
  return new Date(isoStr).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
  });
}

/** Whether a step should be shown as active for today */
export function isStepActiveToday(freq: Freq, d?: Date): boolean {
  const day = (d ?? new Date()).getDay(); // 0=Sun
  switch (freq) {
    case 'daily':    return true;
    case '2x-week':  return day === 2 || day === 5; // Tue, Fri
    case '3x-week':  return day === 1 || day === 3 || day === 6; // Mon, Wed, Sat
    case 'weekly':   return day === 1; // Monday
    default:         return true;
  }
}

export function freqLabel(freq: Freq): string {
  switch (freq) {
    case 'daily':    return 'Daily';
    case '2x-week':  return '2× week';
    case '3x-week':  return '3× week';
    case 'weekly':   return 'Weekly';
  }
}

/** pill classes for metric values (lower-better vs higher-better) */
export function pillClass(value: number, lowerBetter = false): string {
  const v = lowerBetter ? 11 - value : value;
  if (v >= 7) return 'pill-good';
  if (v >= 4) return 'pill-mid';
  return 'pill-bad';
}

export function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

/** Canvas-compress image: max 800px, 0.7 JPEG quality */
export function compressImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = ev => {
      const img = new Image();
      img.onerror = reject;
      img.onload = () => {
        let { width, height } = img;
        const MAX = 800;
        if (width > height && width > MAX) { height = (height * MAX) / width; width = MAX; }
        else if (height > MAX)             { width = (width * MAX) / height; height = MAX; }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        canvas.getContext('2d')!.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.7));
      };
      img.src = ev.target!.result as string;
    };
    reader.readAsDataURL(file);
  });
}

export function downloadJSON(content: string, filename: string) {
  const blob = new Blob([content], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/** Get last N dates as YYYY-MM-DD strings, oldest first */
export function lastNDates(n: number): string[] {
  const result: string[] = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    result.push(dateStr(d));
  }
  return result;
}
