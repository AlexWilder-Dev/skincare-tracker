import { openDB, DBSchema, IDBPDatabase } from 'idb';
import type {
  RoutineStep, CompletionRecord, CheckIn, AppState, PhotoRecord, PhotoSlot,
} from './types';
import { DEFAULT_APP_STATE } from './types';
import { DEFAULT_STEPS, DEFAULT_STEPS_BY_ID } from './defaults';
import { generateId, todayKey, dateStr } from './utils';

/**
 * IndexedDB is the only persistence layer in this app — there is no
 * localStorage anywhere, by design.
 *
 * Schema history:
 *   v1  steps, completions, checkins, appState.
 *       Check-in photos were base64 data URLs on the check-in record.
 *   v2  adds the `photos` store holding real Blobs, moves check-in photos
 *       into it as `photoIds`, and extends appState with the timeline fields.
 */
const DB_NAME = 'skin-routine-v3';
const DB_VERSION = 2;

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
  photos: {
    key: string;
    value: PhotoRecord;
    indexes: { 'by-slot': string; 'by-date': string };
  };
  appState: {
    key: string;
    value: AppState & { id: string };
  };
}

/**
 * Decode a base64 data URL into a Blob synchronously.
 *
 * This has to be synchronous: it runs inside the IndexedDB versionchange
 * transaction, and awaiting a non-IDB promise (fetch, FileReader) would let
 * the transaction auto-close before the writes land.
 */
function dataUrlToBlob(dataUrl: string): Blob | null {
  try {
    const match = /^data:([^;,]*)(;base64)?,([\s\S]*)$/.exec(dataUrl);
    if (!match) return null;
    const mime = match[1] || 'image/jpeg';
    const isBase64 = Boolean(match[2]);
    const payload = match[3];
    if (!isBase64) return new Blob([decodeURIComponent(payload)], { type: mime });
    const binary = atob(payload);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return new Blob([bytes], { type: mime });
  } catch {
    return null;
  }
}

let dbPromise: Promise<IDBPDatabase<SkinDB>> | null = null;

export function getDB() {
  if (!dbPromise) {
    dbPromise = openDB<SkinDB>(DB_NAME, DB_VERSION, {
      upgrade(db, oldVersion, _newVersion, tx) {
        // ── v1: initial stores ────────────────────────────────────────────
        if (oldVersion < 1) {
          const stepStore = db.createObjectStore('steps', { keyPath: 'id' });
          stepStore.createIndex('by-phase', 'phase');
          const compStore = db.createObjectStore('completions', { keyPath: 'id' });
          compStore.createIndex('by-date', 'date');
          db.createObjectStore('checkins', { keyPath: 'id' });
          db.createObjectStore('appState', { keyPath: 'id' });
        }

        // ── v2: photo blobs + timeline state ──────────────────────────────
        if (oldVersion < 2) {
          const photoStore = db.createObjectStore('photos', { keyPath: 'id' });
          photoStore.createIndex('by-slot', 'slot');
          photoStore.createIndex('by-date', 'date');

          // Existing installs only. A fresh install has nothing to migrate and
          // is seeded normally on first read.
          if (oldVersion >= 1) {
            const steps = tx.objectStore('steps');
            const checkins = tx.objectStore('checkins');
            const completions = tx.objectStore('completions');
            const appState = tx.objectStore('appState');
            const photos = tx.objectStore('photos');

            // Bring shipped steps up to the current definition while leaving
            // any user-created steps untouched.
            void steps.getAll().then(existing => {
              const seen = new Set<string>();
              for (const step of existing) {
                seen.add(step.id);
                const shipped = DEFAULT_STEPS_BY_ID[step.id];
                if (shipped) void steps.put({ ...shipped });
              }
              for (const shipped of DEFAULT_STEPS) {
                if (!seen.has(shipped.id)) void steps.put({ ...shipped });
              }
            });

            // Move base64 check-in photos into the photos store as Blobs.
            void checkins.getAll().then(all => {
              for (const ci of all) {
                const legacy = ci.photos ?? [];
                if (!legacy.length) {
                  void checkins.put({ ...ci, photoIds: ci.photoIds ?? [], photos: undefined });
                  continue;
                }
                const ids: string[] = [];
                for (const dataUrl of legacy) {
                  const blob = dataUrlToBlob(dataUrl);
                  if (!blob) continue;
                  const id = `${ci.id}-${ids.length}`;
                  ids.push(id);
                  void photos.put({
                    id,
                    // v1 had no face/arms distinction; existing photos are
                    // assumed to be face shots, which is what v1 prompted for.
                    slot: 'face',
                    blob,
                    width: 0,
                    height: 0,
                    bytes: blob.size,
                    checkInId: ci.id,
                    takenAt: ci.createdAt,
                    date: ci.date.slice(0, 10),
                  });
                }
                void checkins.put({ ...ci, photoIds: ids, photos: undefined });
              }
            });

            // Extend app state, inferring a start date for existing users from
            // their earliest completion so the timeline does not reset them to
            // day 1 and re-lock retinol they had already earned.
            void Promise.all([appState.get('main'), completions.getAll()]).then(
              ([existing, comps]) => {
                if (!existing) return;
                let inferredStart = todayKey();
                if (comps.length) {
                  inferredStart = comps.reduce(
                    (min, c) => (c.date < min ? c.date : min),
                    comps[0].date
                  );
                }
                void appState.put({
                  ...DEFAULT_APP_STATE,
                  ...existing,
                  routineStartDate: existing.routineStartDate ?? inferredStart,
                  id: 'main',
                });
              }
            );
          }
        }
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
    id, stepId, phase: phase as CompletionRecord['phase'], date, completedAt: Date.now(),
  });
  return true;
}

export async function getCompletionsRange(start: string, end: string): Promise<CompletionRecord[]> {
  const db = await getDB();
  const all = await db.getAll('completions');
  return all.filter(c => c.date >= start && c.date <= end);
}

export async function getAllCompletions(): Promise<CompletionRecord[]> {
  const db = await getDB();
  return db.getAll('completions');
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
  const ci = await db.get('checkins', id);
  if (ci?.photoIds?.length) {
    await Promise.all(ci.photoIds.map(pid => db.delete('photos', pid)));
  }
  await db.delete('checkins', id);
}

// ── Photos ─────────────────────────────────────────────────────────────────

export async function savePhoto(
  blob: Blob,
  slot: PhotoSlot,
  meta: { width: number; height: number; checkInId?: string }
): Promise<PhotoRecord> {
  const db = await getDB();
  const record: PhotoRecord = {
    id: generateId(),
    slot,
    blob,
    width: meta.width,
    height: meta.height,
    bytes: blob.size,
    checkInId: meta.checkInId,
    takenAt: Date.now(),
    date: dateStr(new Date()),
  };
  await db.put('photos', record);
  return record;
}

export async function getPhoto(id: string): Promise<PhotoRecord | undefined> {
  const db = await getDB();
  return db.get('photos', id);
}

export async function getPhotos(ids: string[]): Promise<PhotoRecord[]> {
  const db = await getDB();
  const out = await Promise.all(ids.map(id => db.get('photos', id)));
  return out.filter((p): p is PhotoRecord => Boolean(p));
}

export async function getAllPhotos(): Promise<PhotoRecord[]> {
  const db = await getDB();
  const all = await db.getAll('photos');
  return all.sort((a, b) => a.takenAt - b.takenAt);
}

export async function getPhotosBySlot(slot: PhotoSlot): Promise<PhotoRecord[]> {
  const db = await getDB();
  const all = await db.getAllFromIndex('photos', 'by-slot', slot);
  return all.sort((a, b) => a.takenAt - b.takenAt);
}

export async function deletePhoto(id: string): Promise<void> {
  const db = await getDB();
  await db.delete('photos', id);
}

export async function updatePhotoCheckIn(id: string, checkInId: string): Promise<void> {
  const db = await getDB();
  const p = await db.get('photos', id);
  if (p) await db.put('photos', { ...p, checkInId });
}

// ── App state ──────────────────────────────────────────────────────────────

export async function getAppState(): Promise<AppState> {
  const db = await getDB();
  const s = await db.get('appState', 'main');
  return { ...DEFAULT_APP_STATE, ...(s ?? {}) };
}

export async function setAppState(patch: Partial<AppState>): Promise<AppState> {
  const db = await getDB();
  const existing = await db.get('appState', 'main');
  const next: AppState & { id: string } = {
    ...DEFAULT_APP_STATE,
    ...(existing ?? {}),
    ...patch,
    id: 'main',
  };
  await db.put('appState', next);
  return next;
}

// ── Export / import ────────────────────────────────────────────────────────

/**
 * JSON export. Photos are deliberately excluded so the file stays small enough
 * to email or drop into a note — they have a separate zip export.
 */
export async function exportData(): Promise<string> {
  const db = await getDB();
  const [steps, completions, checkins, appState, photos] = await Promise.all([
    db.getAll('steps'),
    db.getAll('completions'),
    db.getAll('checkins'),
    db.get('appState', 'main'),
    db.getAll('photos'),
  ]);
  return JSON.stringify(
    {
      version: DB_VERSION,
      exportedAt: new Date().toISOString(),
      steps,
      completions,
      // Strip both the blob payloads and any legacy base64 strings.
      checkins: checkins.map(ci => ({ ...ci, photos: undefined })),
      appState,
      photoManifest: photos.map(p => ({
        id: p.id, slot: p.slot, date: p.date, takenAt: p.takenAt,
        bytes: p.bytes, checkInId: p.checkInId,
      })),
      note: 'Photos are not included in this file. Use "Export photos" for a zip of the images.',
    },
    null,
    2
  );
}

export async function importData(json: string): Promise<void> {
  const data = JSON.parse(json);
  const db = await getDB();
  const tx = db.transaction(['steps', 'completions', 'checkins', 'appState'], 'readwrite');
  await tx.objectStore('steps').clear();
  await tx.objectStore('completions').clear();
  await tx.objectStore('checkins').clear();

  for (const s of data.steps ?? []) void tx.objectStore('steps').put(s);
  for (const c of data.completions ?? []) void tx.objectStore('completions').put(c);
  for (const ci of data.checkins ?? []) {
    void tx.objectStore('checkins').put({ ...ci, photoIds: ci.photoIds ?? [], photos: undefined });
  }
  if (data.appState) {
    void tx.objectStore('appState').put({ ...DEFAULT_APP_STATE, ...data.appState, id: 'main' });
  }
  await tx.done;
}
