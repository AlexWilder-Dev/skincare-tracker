import type { RoutineStep } from './types';
import { RETINOL_UNLOCK_DAY } from './timeline';

/**
 * The routine, as shipped.
 *
 * Step ids are deliberately stable across versions (m1..m6, e1..e4) because
 * completion records are keyed by step id. Changing an id would orphan the
 * user's history, so new steps get new ids and existing ones keep theirs.
 */
export const DEFAULT_STEPS: RoutineStep[] = [
  // ── Morning ──────────────────────────────────────────────────────────────
  {
    id: 'm1', name: 'Cleanse',
    product: 'La Roche-Posay Toleriane Dermo Cleanser',
    note: 'Lukewarm water only — hot water triggers flushing',
    phase: 'morning', freq: 'daily', order: 0, createdAt: 0,
    productId: 'cleanser',
  },
  {
    id: 'm2', name: 'Niacinamide',
    product: 'The Ordinary Niacinamide 10% + Zinc',
    note: 'Apply before azelaic acid',
    phase: 'morning', freq: 'daily', order: 1, createdAt: 0,
    productId: 'niacinamide',
  },
  {
    id: 'm3', name: 'Azelaic Acid',
    product: 'The Ordinary Azelaic Acid 10%',
    note: 'Thin, even layer — let it absorb before moisturising',
    phase: 'morning', freq: 'daily', order: 2, createdAt: 0,
    productId: 'azelaic', absorptionTimer: true,
  },
  {
    id: 'm4', name: 'Moisturise',
    product: 'CeraVe Moisturising Cream',
    note: 'Ceramide-based, non-comedogenic',
    phase: 'morning', freq: 'daily', order: 3, createdAt: 0,
    productId: 'moisturiser',
  },
  {
    id: 'm5', name: 'SPF 50 Mineral',
    product: 'Altruist Mineral SPF50',
    note: 'Every day, indoors or out — two fingers for face and neck',
    phase: 'morning', freq: 'daily', order: 4, createdAt: 0,
    productId: 'spf',
  },
  {
    id: 'm6', name: 'Caffeine Eyes',
    product: 'The Ordinary Caffeine Solution 5% + EGCG',
    note: 'Pat along the orbital bone with your ring finger, never rub',
    phase: 'morning', freq: 'daily', order: 5, createdAt: 0,
    productId: 'caffeine',
  },

  // ── Evening ──────────────────────────────────────────────────────────────
  {
    id: 'e1', name: 'Cleanse',
    product: 'La Roche-Posay Toleriane Dermo Cleanser',
    note: 'Take off the day’s SPF thoroughly',
    phase: 'evening', freq: 'daily', order: 0, createdAt: 0,
    productId: 'cleanser',
  },
  {
    id: 'e2', name: 'Azelaic Acid',
    product: 'The Ordinary Azelaic Acid 10%',
    note: 'Twice daily is the clinical protocol',
    phase: 'evening', freq: 'daily', order: 1, createdAt: 0,
    productId: 'azelaic', absorptionTimer: true,
  },
  {
    id: 'e3', name: 'Retinol',
    product: 'The Ordinary Retinol 0.2% in Squalane',
    note: 'Completely dry skin. Skip if the skin is flaring.',
    phase: 'evening', freq: '2x-week', order: 2, createdAt: 0,
    productId: 'retinol', unlockDay: RETINOL_UNLOCK_DAY, timeline: 'skincare',
  },
  {
    id: 'e4', name: 'Moisturise',
    product: 'CeraVe Moisturising Cream',
    note: 'More generous than the morning application',
    phase: 'evening', freq: 'daily', order: 3, createdAt: 0,
    productId: 'moisturiser',
  },

  // ── Body ─────────────────────────────────────────────────────────────────
  {
    id: 'b1', name: 'SA Smoothing Cream',
    product: 'CeraVe SA Smoothing Cream',
    note: 'After showering, onto damp skin',
    phase: 'body', freq: 'as-needed', order: 0, createdAt: 0,
    productId: 'sa-cream', freqLabelOverride: '3–4x week',
  },

  // ── Minoxidil (independent timeline) ─────────────────────────────────────
  {
    id: 'x-am', name: 'Minoxidil — Morning',
    product: 'Regaine 5% Foam',
    note: 'Dry beard area, before skincare. Wash hands immediately after.',
    phase: 'minoxidil', freq: 'daily', order: 0, createdAt: 0,
    productId: 'minoxidil', timeline: 'minoxidil',
    dryingNotice: 'Let it dry fully before applying anything else.',
  },
  {
    id: 'x-pm', name: 'Minoxidil — Evening',
    product: 'Regaine 5% Foam',
    note: 'Dry beard area, before skincare. Wash hands immediately after.',
    phase: 'minoxidil', freq: 'daily', order: 1, createdAt: 0,
    productId: 'minoxidil', timeline: 'minoxidil',
    dryingNotice: 'Let it dry fully before applying anything else.',
  },
];

/** Steps that ship with the app, keyed by id — used by the v2 migration. */
export const DEFAULT_STEPS_BY_ID: Record<string, RoutineStep> = Object.fromEntries(
  DEFAULT_STEPS.map(s => [s.id, s])
);

export { AVOID_ITEMS } from './products';
