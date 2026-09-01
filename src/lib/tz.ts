/**
 * Europe/London wall-clock helpers.
 *
 * The app is used in the UK, which switches between GMT (UTC+0) and BST
 * (UTC+1). Nothing here hardcodes a UTC hour — every decision is made against
 * the actual London wall clock via the IANA database, so the twice-yearly
 * clock change is handled without a code change.
 *
 * Shared by the cron handler (server) and the local-notification fallback
 * (client), so it must stay free of browser and Node specifics.
 */

export const LONDON = 'Europe/London';

/** Morning and evening reminder hours, in London local time. */
export const MORNING_HOUR = 8;
export const EVENING_HOUR = 20;

export interface LondonParts {
  year: number;
  month: number; // 1-12
  day: number;
  hour: number;
  minute: number;
  second: number;
  /** YYYY-MM-DD in London local time. */
  dateKey: string;
}

const partsFormatter = new Intl.DateTimeFormat('en-GB', {
  timeZone: LONDON,
  hour12: false,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
});

/** Break an instant down into London wall-clock components. */
export function londonParts(date: Date = new Date()): LondonParts {
  const map: Record<string, string> = {};
  for (const p of partsFormatter.formatToParts(date)) {
    if (p.type !== 'literal') map[p.type] = p.value;
  }
  const year = Number(map.year);
  const month = Number(map.month);
  const day = Number(map.day);
  // en-GB renders midnight as "24" in some runtimes; normalise it.
  const hour = Number(map.hour) % 24;
  return {
    year,
    month,
    day,
    hour,
    minute: Number(map.minute),
    second: Number(map.second),
    dateKey: `${map.year}-${map.month}-${map.day}`,
  };
}

/** Offset of Europe/London from UTC, in ms, at a given instant. */
export function londonOffsetMs(at: Date = new Date()): number {
  const p = londonParts(at);
  const asIfUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
  // Discard sub-second drift so the result is a clean offset.
  return asIfUtc - Math.floor(at.getTime() / 1000) * 1000;
}

/** True when London is currently on British Summer Time. */
export function isBST(at: Date = new Date()): boolean {
  return londonOffsetMs(at) === 3_600_000;
}

/**
 * The UTC instant at which the London wall clock reads the given local time.
 *
 * Resolved by guessing, measuring the real offset at that guess, correcting,
 * then measuring once more — which settles the DST boundary cases where the
 * offset at the guess differs from the offset at the answer.
 */
export function londonTimeToUtc(
  year: number,
  month: number, // 1-12
  day: number,
  hour: number,
  minute = 0
): Date {
  let ts = Date.UTC(year, month - 1, day, hour, minute);
  for (let i = 0; i < 2; i++) {
    const offset = londonOffsetMs(new Date(ts));
    const corrected = Date.UTC(year, month - 1, day, hour, minute) - offset;
    if (corrected === ts) break;
    ts = corrected;
  }
  return new Date(ts);
}

export type Slot = 'morning' | 'evening';

export interface Occurrence {
  slot: Slot;
  /** UTC instant of this reminder. */
  at: Date;
  /** London date key it belongs to. */
  dateKey: string;
}

/**
 * The next `days` days of reminder occurrences, from `from` onward.
 * Occurrences already in the past are skipped.
 */
export function upcomingOccurrences(days = 7, from: Date = new Date()): Occurrence[] {
  const out: Occurrence[] = [];
  const start = londonParts(from);

  for (let i = 0; i < days + 1; i++) {
    // Step by London calendar days.
    const base = new Date(Date.UTC(start.year, start.month - 1, start.day + i));
    const y = base.getUTCFullYear();
    const m = base.getUTCMonth() + 1;
    const d = base.getUTCDate();
    const dateKey = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;

    for (const [slot, hour] of [
      ['morning', MORNING_HOUR],
      ['evening', EVENING_HOUR],
    ] as [Slot, number][]) {
      const at = londonTimeToUtc(y, m, d, hour);
      if (at.getTime() > from.getTime()) out.push({ slot, at, dateKey });
    }
  }

  return out.sort((a, b) => a.at.getTime() - b.at.getTime()).slice(0, days * 2);
}

/** Copy for each reminder, as specified. */
export const REMINDER_COPY: Record<Slot, { title: string; body: string }> = {
  morning: {
    title: 'Morning routine time 🌿',
    body: 'Cleanse, niacinamide, azelaic acid, moisturiser, SPF.',
  },
  evening: {
    title: 'Evening routine time 🌙',
    body: 'Cleanse, azelaic acid, moisturiser.',
  },
};

/**
 * Which reminder slot, if any, the given instant falls in.
 *
 * Used by the cron handler. Vercel's Hobby plan only guarantees the hour a
 * cron fires in (±59 min), so the check is "is the London hour equal to the
 * slot hour" rather than an exact time match. Two daily crons per slot — one
 * an hour apart — mean exactly one of them lands inside the right London hour
 * whether the UK is on GMT or BST.
 */
export function slotForInstant(at: Date = new Date()): Slot | null {
  const { hour } = londonParts(at);
  if (hour === MORNING_HOUR) return 'morning';
  if (hour === EVENING_HOUR) return 'evening';
  return null;
}
