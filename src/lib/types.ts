// ── Routine ────────────────────────────────────────────────────────────────

export type Phase = 'morning' | 'evening' | 'body' | 'minoxidil';

export type Freq =
  | 'daily'
  | '2x-week'      // Tue & Fri
  | '3x-week'
  | 'weekly'
  | 'as-needed'    // always available, suggested cadence shown in the badge
  | 'twice-daily';

export interface RoutineStep {
  id: string;
  name: string;
  product: string;
  note?: string;
  phase: Phase;
  freq: Freq;
  order: number;
  createdAt: number;
  /** Links the step to a card in the product library. */
  productId?: string;
  /** Day number (1-indexed from the routine start date) this step unlocks on. */
  unlockDay?: number;
  /** Gated by the independent minoxidil start date rather than the skincare timeline. */
  timeline?: 'skincare' | 'minoxidil';
  /** Show the optional 60-second absorption countdown after ticking this step. */
  absorptionTimer?: boolean;
  /** Static notice rendered on the card (not a countdown). */
  dryingNotice?: string;
  /** Cadence text shown in the frequency badge, when it differs from `freq`. */
  freqLabelOverride?: string;
}

export interface CompletionRecord {
  id: string;
  stepId: string;
  phase: Phase;
  date: string; // YYYY-MM-DD (local)
  completedAt: number;
}

// ── Check-ins ──────────────────────────────────────────────────────────────

export type PhotoSlot = 'face' | 'arms';

export interface CheckIn {
  id: string;
  date: string;     // ISO timestamp
  redness: number;  // 1-10
  blemish: number;  // 1-10
  overall: number;  // 1-10
  eyes: number;     // 1-10
  notes: string;
  /** Ids into the `photos` store. Replaces the legacy base64 `photos` array. */
  photoIds: string[];
  /** Legacy v1 field — base64 data URLs. Retained so v1 exports still import. */
  photos?: string[];
  createdAt: number;
}

/** A progress photo. The image itself is a Blob, never a base64 string. */
export interface PhotoRecord {
  id: string;
  slot: PhotoSlot;
  blob: Blob;
  width: number;
  height: number;
  bytes: number;
  /** Check-in this photo belongs to, when taken as part of one. */
  checkInId?: string;
  takenAt: number;
  date: string; // YYYY-MM-DD (local)
}

// ── App state ──────────────────────────────────────────────────────────────

export interface AppState {
  onboardingComplete: boolean;
  /** YYYY-MM-DD. Day 1 of the guided skincare timeline. */
  routineStartDate: string | null;
  /** YYYY-MM-DD. Independent of the skincare timeline. */
  minoxidilStartDate: string | null;
  /** Milestone ids the user has already dismissed. */
  seenMilestones: string[];
  /** The day-28 GP / Skinoren prompt has been dismissed. */
  gpPromptDismissed: boolean;
  /** ISO date of the last weekly photo check-in prompt the user dismissed. */
  lastCheckInPromptDismissed: string | null;
  /** Whether the user has opted into push reminders on this device. */
  pushEnabled: boolean;
  /** Whether the iOS install hint has been dismissed. */
  installHintDismissed: boolean;
}

export const DEFAULT_APP_STATE: AppState = {
  onboardingComplete: false,
  routineStartDate: null,
  minoxidilStartDate: null,
  seenMilestones: [],
  gpPromptDismissed: false,
  lastCheckInPromptDismissed: null,
  pushEnabled: false,
  installHintDismissed: false,
};

// ── Product library ────────────────────────────────────────────────────────

export type RoutineSlot = 'morning' | 'evening' | 'both' | 'body';

export interface Product {
  id: string;
  name: string;
  brand: string;
  /** One plain sentence: what it is. */
  what: string;
  /** What it treats. */
  treats: string;
  /** Step-by-step application. */
  howTo: string[];
  slot: RoutineSlot;
  warnings?: string[];
  /** Day number this product unlocks on (1 = available from day one). */
  unlockDay?: number;
  timeline?: 'skincare' | 'minoxidil';
}
