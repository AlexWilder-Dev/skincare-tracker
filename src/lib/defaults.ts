import type { RoutineStep } from './types';

export const DEFAULT_STEPS: RoutineStep[] = [
  // ── Morning ─────────────────────────────────────────────────────────────
  {
    id: 'm1', name: 'Cleanse',
    product: 'La Roche-Posay Toleriane / Cetaphil',
    note: 'Lukewarm water only — hot water triggers rosacea',
    phase: 'morning', freq: 'daily', order: 0, createdAt: 0,
  },
  {
    id: 'm2', name: 'Niacinamide',
    product: 'The Ordinary Niacinamide 10% + Zinc',
    note: 'Apply before azelaic acid',
    phase: 'morning', freq: 'daily', order: 1, createdAt: 0,
  },
  {
    id: 'm3', name: 'Azelaic Acid',
    product: 'The Ordinary 10% / Skinoren 20% (Rx)',
    note: 'Let absorb 60 seconds before next step',
    phase: 'morning', freq: 'daily', order: 2, createdAt: 0,
  },
  {
    id: 'm4', name: 'Moisturise',
    product: 'CeraVe Moisturising Cream',
    note: 'Non-comedogenic, ceramide-based',
    phase: 'morning', freq: 'daily', order: 3, createdAt: 0,
  },
  {
    id: 'm5', name: 'SPF 50 Mineral',
    product: 'LRP Anthelios UVMune / Altruist Mineral',
    note: 'Zinc/titanium only — no chemical filters',
    phase: 'morning', freq: 'daily', order: 4, createdAt: 0,
  },
  {
    id: 'm6', name: 'Caffeine Eyes',
    product: 'The Ordinary Caffeine Solution 5%',
    note: 'Pat gently with ring finger, never rub',
    phase: 'morning', freq: 'daily', order: 5, createdAt: 0,
  },
  // ── Evening ─────────────────────────────────────────────────────────────
  {
    id: 'e1', name: 'Cleanse',
    product: 'Same as morning',
    note: 'Remove SPF and daily buildup thoroughly',
    phase: 'evening', freq: 'daily', order: 0, createdAt: 0,
  },
  {
    id: 'e2', name: 'Azelaic Acid',
    product: 'The Ordinary 10% / Skinoren 20% (Rx)',
    note: 'Twice daily is the clinical protocol',
    phase: 'evening', freq: 'daily', order: 1, createdAt: 0,
  },
  {
    id: 'e3', name: 'Retinol',
    product: 'The Ordinary 0.2% / Medik8 Crystal Retinal 1',
    note: 'ONLY on calm skin days — pause if rosacea flares',
    phase: 'evening', freq: '2x-week', order: 2, createdAt: 0,
  },
  {
    id: 'e4', name: 'Moisturise',
    product: 'CeraVe Moisturising Cream',
    note: 'More generous application than AM is fine',
    phase: 'evening', freq: 'daily', order: 3, createdAt: 0,
  },
];

export const AVOID_ITEMS = [
  'Alcohol (ethanol, denatured, isopropyl)',
  'Fragrance — synthetic or natural',
  'Witch hazel',
  'Menthol, peppermint, eucalyptus oil',
  'Glycolic acid and AHAs',
  'Benzoyl peroxide',
  'Sodium Lauryl Sulfate (SLS)',
  'Essential oils of any kind',
];
