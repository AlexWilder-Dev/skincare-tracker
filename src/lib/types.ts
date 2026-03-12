export type Phase = 'morning' | 'evening';
export type Freq = 'daily' | '2x-week' | '3x-week' | 'weekly';

export interface RoutineStep {
  id: string;
  name: string;
  product: string;
  note?: string;
  phase: Phase;
  freq: Freq;
  order: number;
  createdAt: number;
}

export interface CompletionRecord {
  id: string;
  stepId: string;
  phase: Phase;
  date: string; // YYYY-MM-DD
  completedAt: number;
}

export interface CheckIn {
  id: string;
  date: string;     // ISO string e.g. 2024-01-15T10:00:00.000Z
  redness: number;  // 1-10
  blemish: number;  // 1-10
  overall: number;  // 1-10
  eyes: number;     // 1-10
  notes: string;
  photos: string[]; // compressed base64 data URLs
  createdAt: number;
}

export interface AppState {
  onboardingComplete: boolean;
}
