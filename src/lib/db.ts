import { openDB, DBSchema, IDBPDatabase } from 'idb';
import type { RoutineStep, CompletionRecord, CheckIn, AppState } from './types';

interface SkinDB extends DBSchema {
  steps: {
    key: string;
    value: RoutineStep;
    indexes: { 'by-phase': string };
  };
  completions: {
    key: string;
    value: CompletionRecord;
    indexes: { 'by-date': string };
  };
  checkins: {
    key: string;
    value: CheckIn;
  };
  appState: {
    key: string;
    value: AppState & { id: string };
  };
}

let dbPromise: Promise<IDBPDatabase<SkinDB>> | null = null;

export function getDB() {
  if (!dbPromise) {
    dbPromise = openDB<SkinDB>('skin-routine-v3', 1, {
      upgrade(db) {
        const stepStore = db.createObjectStore('steps', { keyPath: 'id' });
        stepStore.createIndex('by-phase', 'phase');

        const compStore = db.createObjectStore('completions', { keyPath: 'id' });
        compStore.createIndex('by-date', 'date');

        db.createObjectStore('checkins', { keyPath: 'id' });
        db.createObjectStore('appState', { keyPath: 'id' });
      },
    });
  }
  return dbPromise;
}

// ── Steps ──────────────────────────────────────────────────────────────────

export async function getAllSteps(): Promise<RoutineStep[]> {
  const db = await getDB();
  return db.getAll('steps');
}

export async function saveStep(step: RoutineStep): Promise<void> {
  const db = await getDB();
  await db.put('steps', step);
}

export async function deleteStep(id: string): Promise<void> {
  const db = await getDB();
  await db.delete('steps', id);
}

// ── Completions ────────────────────────────────────────────────────────────

export async function getCompletionsForDate(date: string): Promise<CompletionRecord[]> {
  const db = await getDB();
  return db.getAllFromIndex('completions', 'by-date', date);
}

export async function toggleCompletion(
  stepId: string,
  phase: string,
  date: string
): Promise<boolean> {
  const db = await getDB();
  const id = `${stepId}||${date}||${phase}`;
  const existing = await db.get('completions', id);
  if (existing) {
    await db.delete('completions', id);
    return false;
  }
  await db.put('completions', {
    id,
    stepId,
    phase: phase as any,
    date,
    completedAt: Date.now(),
  });
  return true;
}

export async function getCompletionsRange(start: string, end: string): Promise<CompletionRecord[]> {
  const db = await getDB();
  const all = await db.getAll('completions');
  return all.filter(c => c.date >= start && c.date <= end);
}

// ── Check-ins ──────────────────────────────────────────────────────────────

export async function getAllCheckIns(): Promise<CheckIn[]> {
  const db = await getDB();
  const all = await db.getAll('checkins');
  return all.sort((a, b) => b.createdAt - a.createdAt);
}

export async function saveCheckIn(ci: CheckIn): Promise<void> {
  const db = await getDB();
  await db.put('checkins', ci);
}

export async function deleteCheckIn(id: string): Promise<void> {
  const db = await getDB();
  await db.delete('checkins', id);
}

// ── App State ──────────────────────────────────────────────────────────────

export async function getAppState(): Promise<AppState> {
  const db = await getDB();
  const s = await db.get('appState', 'main');
  return s ?? { onboardingComplete: false };
}

export async function setAppState(patch: Partial<AppState>): Promise<void> {
  const db = await getDB();
  const existing = await db.get('appState', 'main');
  await db.put('appState', {
    onboardingComplete: false,
    ...existing,
    ...patch,
    id: 'main',
  });
}

// ── Export / Import ────────────────────────────────────────────────────────

export async function exportData(): Promise<string> {
  const db = await getDB();
  const [steps, completions, checkins, appState] = await Promise.all([
    db.getAll('steps'),
    db.getAll('completions'),
    db.getAll('checkins'),
    db.get('appState', 'main'),
  ]);
  return JSON.stringify({
    version: 1,
    exportedAt: new Date().toISOString(),
    steps,
    completions,
    checkins,
    appState,
  }, null, 2);
}

export async function importData(json: string): Promise<void> {
  const data = JSON.parse(json);
  const db = await getDB();
  const tx = db.transaction(['steps', 'completions', 'checkins', 'appState'], 'readwrite');
  await tx.objectStore('steps').clear();
  await tx.objectStore('completions').clear();
  await tx.objectStore('checkins').clear();
  for (const s of data.steps ?? []) await tx.objectStore('steps').put(s);
  for (const c of data.completions ?? []) await tx.objectStore('completions').put(c);
  for (const ci of data.checkins ?? []) await tx.objectStore('checkins').put(ci);
  if (data.appState) await tx.objectStore('appState').put(data.appState);
  await tx.done;
}
