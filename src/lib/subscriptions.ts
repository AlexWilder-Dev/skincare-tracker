import { put, get } from '@vercel/blob';

/**
 * Server-side push subscription store, backed by Vercel Blob.
 *
 * Vercel Functions are stateless, so a subscription registered by the browser
 * has to be written somewhere the cron handler can read it back later. Blob is
 * the storage product available on this account's plan without linking a
 * third-party marketplace integration.
 *
 * Everything is written with `access: 'private'`, because a PushSubscription's
 * endpoint and keys are effectively a capability: anyone holding them can send
 * a notification to that device.
 */

const SUBS_PATH = 'push/subscriptions.json';
const STATE_PATH = 'push/send-state.json';

export interface StoredSubscription {
  endpoint: string;
  keys: { p256dh: string; auth: string };
  timeZone: string;
  userAgent?: string;
  createdAt: string;
  /** Consecutive delivery failures; used to prune dead endpoints. */
  failures?: number;
}

export interface SendState {
  /** Keys of the form `${dateKey}:${slot}` that have already been sent. */
  sent: string[];
  updatedAt: string;
}

async function readJson<T>(pathname: string, fallback: T): Promise<T> {
  try {
    const result = await get(pathname, { access: 'private', useCache: false });
    if (!result) return fallback;
    const text = await new Response(result.stream).text();
    return JSON.parse(text) as T;
  } catch {
    // A missing blob is the normal first-run case, not an error.
    return fallback;
  }
}

async function writeJson(pathname: string, value: unknown): Promise<void> {
  await put(pathname, JSON.stringify(value, null, 2), {
    access: 'private',
    contentType: 'application/json',
    addRandomSuffix: false,
    allowOverwrite: true,
    cacheControlMaxAge: 0,
  });
}

export async function readSubscriptions(): Promise<StoredSubscription[]> {
  const data = await readJson<{ subscriptions?: StoredSubscription[] }>(SUBS_PATH, {});
  return Array.isArray(data.subscriptions) ? data.subscriptions : [];
}

export async function writeSubscriptions(subscriptions: StoredSubscription[]): Promise<void> {
  await writeJson(SUBS_PATH, { subscriptions, updatedAt: new Date().toISOString() });
}

/** Add or refresh a subscription, keyed by endpoint. */
export async function addSubscription(sub: StoredSubscription): Promise<number> {
  const existing = await readSubscriptions();
  const others = existing.filter(s => s.endpoint !== sub.endpoint);
  const next = [...others, { ...sub, failures: 0 }];
  await writeSubscriptions(next);
  return next.length;
}

export async function removeSubscription(endpoint: string): Promise<number> {
  const existing = await readSubscriptions();
  const next = existing.filter(s => s.endpoint !== endpoint);
  if (next.length !== existing.length) await writeSubscriptions(next);
  return next.length;
}

// ── Send de-duplication ────────────────────────────────────────────────────

export async function readSendState(): Promise<SendState> {
  return readJson<SendState>(STATE_PATH, { sent: [], updatedAt: new Date().toISOString() });
}

export async function markSent(key: string): Promise<void> {
  const state = await readSendState();
  if (state.sent.includes(key)) return;
  // Keep the tail only; this list is a dedupe guard, not a log.
  const sent = [...state.sent, key].slice(-40);
  await writeJson(STATE_PATH, { sent, updatedAt: new Date().toISOString() });
}

export async function alreadySent(key: string): Promise<boolean> {
  const state = await readSendState();
  return state.sent.includes(key);
}
