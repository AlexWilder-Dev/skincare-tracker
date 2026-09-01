import type { Product } from './types';
import { RETINOL_UNLOCK_DAY } from './timeline';

/**
 * The product library. This content is static and ships with the app — it is
 * never fetched at runtime, so every card is readable offline.
 */
export const PRODUCTS: Product[] = [
  {
    id: 'cleanser',
    name: 'Toleriane Dermo Cleanser',
    brand: 'La Roche-Posay',
    what: 'A soap-free cream cleanser that lifts off oil and sunscreen without stripping the skin.',
    treats: 'Daily grime, excess oil and SPF residue, on skin that reacts badly to foaming washes.',
    howTo: [
      'Use on damp skin, morning and evening.',
      'Massage a ten-pence-sized amount over the face for about 20 seconds.',
      'Rinse with lukewarm water — hot water triggers flushing.',
      'Pat dry with a clean towel. Do not rub.',
    ],
    slot: 'both',
    warnings: ['Avoid hot water, which aggravates redness and rosacea.'],
  },
  {
    id: 'niacinamide',
    name: 'Niacinamide 10% + Zinc 1%',
    brand: 'The Ordinary',
    what: 'A vitamin B3 serum that calms visible redness and helps regulate how much oil the skin makes.',
    treats: 'Enlarged-looking pores, congestion, uneven tone and background redness.',
    howTo: [
      'Apply to clean, dry skin in the morning only.',
      'Two or three drops is enough for the whole face.',
      'Spread evenly and let it sink in before the next step.',
    ],
    slot: 'morning',
    warnings: ['Applied before azelaic acid, never mixed in the palm with it.'],
  },
  {
    id: 'azelaic',
    name: 'Azelaic Acid 10%',
    brand: 'The Ordinary',
    what: 'A gentle acid in a cream-gel base that reduces redness and clears blocked pores.',
    treats: 'Rosacea, papules, sebaceous filaments and post-inflammatory marks.',
    howTo: [
      'Apply a pea-sized amount to dry skin, morning and evening.',
      'Spread thinly and evenly — a thick layer pills under sunscreen.',
      'Let it absorb for a full 60 seconds before moisturising.',
    ],
    slot: 'both',
    warnings: [
      'A mild tingle for the first week or two is normal. Persistent stinging or burning is not — reduce to once daily.',
      'The prescription version, Skinoren, is 20%. Ask your GP if the 10% has plateaued.',
    ],
  },
  {
    id: 'moisturiser',
    name: 'Moisturising Cream',
    brand: 'CeraVe',
    what: 'A rich ceramide cream that rebuilds the skin barrier and holds water in.',
    treats: 'Dryness, tightness and the barrier damage that actives can cause over time.',
    howTo: [
      'Apply to slightly damp skin after your actives have absorbed.',
      'Use morning and evening. Be more generous in the evening.',
      'Take it down over the jaw and onto the neck.',
    ],
    slot: 'both',
  },
  {
    id: 'spf',
    name: 'Mineral SPF50',
    brand: 'Altruist',
    what: 'A mineral sunscreen using zinc and titanium rather than chemical filters.',
    treats: 'UV exposure — the single largest driver of rosacea flares and pigmentation.',
    howTo: [
      'Last step of the morning routine, every day, indoors or out.',
      'Use roughly two fingers’ length for face and neck.',
      'Reapply if you are outdoors for long stretches.',
    ],
    slot: 'morning',
    warnings: ['Mineral filters only. Chemical filters sting reactive skin.'],
  },
  {
    id: 'caffeine',
    name: 'Caffeine Solution 5% + EGCG',
    brand: 'The Ordinary',
    what: 'A lightweight eye serum that constricts vessels to reduce puffiness and shadowing.',
    treats: 'Under-eye darkness and morning puffiness.',
    howTo: [
      'Morning only, on clean skin before moisturiser.',
      'One drop per eye.',
      'Pat gently along the orbital bone with your ring finger.',
      'Never rub or drag the skin here.',
    ],
    slot: 'morning',
    warnings: ['Keep clear of the lash line and the eye itself.'],
  },
  {
    id: 'retinol',
    name: 'Retinol 0.2% in Squalane',
    brand: 'The Ordinary',
    what: 'A low-strength retinol in a squalane base that speeds up skin turnover.',
    treats: 'Texture, congestion, fine lines and slow-fading marks.',
    howTo: [
      'Evening only, on Tuesdays and Fridays.',
      'Apply to completely dry skin — damp skin increases irritation.',
      'Three or four drops, avoiding the eye area and the corners of the nose.',
      'Follow with moisturiser.',
    ],
    slot: 'evening',
    unlockDay: RETINOL_UNLOCK_DAY,
    timeline: 'skincare',
    warnings: [
      'Unlocks on day 15 so the skin has two weeks to settle on azelaic acid first.',
      'Skip it if the skin is actively flaring, peeling or stinging.',
      'Retinol increases sun sensitivity — the morning SPF is not optional.',
    ],
  },
  {
    id: 'sa-cream',
    name: 'SA Smoothing Cream',
    brand: 'CeraVe',
    what: 'A body moisturiser with salicylic acid that softens rough, bumpy skin.',
    treats: 'Keratosis pilaris and general roughness on the arms and legs.',
    howTo: [
      'Three or four times a week, after showering.',
      'Apply to damp skin so it seals in the water.',
      'Concentrate on the upper arms and thighs.',
    ],
    slot: 'body',
    warnings: ['Body only. Do not use on the face.'],
  },
  {
    id: 'minoxidil',
    name: 'Regaine 5% Foam',
    brand: 'Regaine',
    what: 'A topical foam that extends the growth phase of the hair follicle.',
    treats: 'Patchy or thin beard growth.',
    howTo: [
      'Twice daily, to a dry beard area.',
      'Half a capful, worked into the skin — not the hair.',
      'Wash your hands immediately afterwards.',
      'Let it dry fully before applying anything else.',
      'Apply before your skincare routine, not after.',
    ],
    slot: 'both',
    timeline: 'minoxidil',
    warnings: [
      'This is off-label use. Regaine is licensed for the scalp, not the face.',
      'Results take 6 to 12 months. There is no faster version of this.',
      'Results revert if you stop. Maintaining the gain means continuing to use it.',
      'Never apply skincare on top before it has dried — that carries it where it is not wanted.',
    ],
  },
];

export const PRODUCTS_BY_ID: Record<string, Product> = Object.fromEntries(
  PRODUCTS.map(p => [p.id, p])
);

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
