import { NextRequest, NextResponse } from 'next/server';
import webpush from 'web-push';
import {
  readSubscriptions, writeSubscriptions, alreadySent, markSent,
  type StoredSubscription,
} from '@/lib/subscriptions';
import { slotForInstant, londonParts, isBST, REMINDER_COPY, type Slot } from '@/lib/tz';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 30;

function configureWebPush(): boolean {
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  const subject = process.env.VAPID_SUBJECT || 'mailto:noreply@example.com';
  if (!publicKey || !privateKey) return false;
  webpush.setVapidDetails(subject, publicKey, privateKey);
  return true;
}

/**
 * Cron requests carry `Authorization: Bearer $CRON_SECRET`. A manual call may
 * pass the same secret as `?secret=` so the endpoint can be exercised by hand
 * without exposing it to the open internet.
 */
function isAuthorised(req: NextRequest): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const header = req.headers.get('authorization');
  if (header === `Bearer ${secret}`) return true;
  return req.nextUrl.searchParams.get('secret') === secret;
}

interface SendOutcome {
  sent: number;
  failed: number;
  pruned: number;
}

async function sendToAll(slot: Slot): Promise<SendOutcome> {
  const subs = await readSubscriptions();
  if (subs.length === 0) return { sent: 0, failed: 0, pruned: 0 };

  const copy = REMINDER_COPY[slot];
  const payload = JSON.stringify({
    title: copy.title,
    body: copy.body,
    slot,
    url: '/',
    tag: `skin-${slot}`,
  });

  const survivors: StoredSubscription[] = [];
  let sent = 0;
  let failed = 0;
  let pruned = 0;

  await Promise.all(
    subs.map(async sub => {
      try {
        await webpush.sendNotification(
          { endpoint: sub.endpoint, keys: sub.keys },
          payload,
          { TTL: 3600, urgency: 'normal' }
        );
        sent++;
        survivors.push({ ...sub, failures: 0 });
      } catch (err) {
        const status = (err as { statusCode?: number }).statusCode;
        // 404/410 mean the browser has permanently discarded this endpoint.
        if (status === 404 || status === 410) {
          pruned++;
          return;
        }
        failed++;
        const failures = (sub.failures ?? 0) + 1;
        // Give a flaky endpoint a few chances before dropping it.
        if (failures < 5) survivors.push({ ...sub, failures });
        else pruned++;
      }
    })
  );

  if (pruned > 0 || failed > 0 || sent > 0) {
    await writeSubscriptions(survivors);
  }
  return { sent, failed, pruned };
}

/**
 * Cron target.
 *
 * Four daily crons fire at 07:00, 08:00, 19:00 and 20:00 UTC. This handler
 * does not trust those hours: it asks what the Europe/London wall clock reads
 * right now and only sends when that is 08:00 or 20:00. Exactly one cron of
 * each pair lands inside the correct London hour, whether the UK is on GMT or
 * BST, so the twice-yearly clock change needs no redeploy.
 *
 * The Hobby plan only guarantees the hour a cron fires in (±59 min), which is
 * why the check is hour-level rather than exact.
 */
export async function GET(req: NextRequest) {
  if (!isAuthorised(req)) {
    return NextResponse.json({ ok: false, error: 'Unauthorised' }, { status: 401 });
  }

  const now = new Date();
  const london = londonParts(now);
  const forced = req.nextUrl.searchParams.get('slot') as Slot | null;
  const slot = forced ?? slotForInstant(now);

  const context = {
    utc: now.toISOString(),
    londonTime: `${london.dateKey} ${String(london.hour).padStart(2, '0')}:${String(london.minute).padStart(2, '0')}`,
    bst: isBST(now),
  };

  if (!slot) {
    return NextResponse.json({
      ok: true,
      skipped: true,
      reason: `London hour is ${london.hour}, not a reminder hour (08 or 20)`,
      ...context,
    });
  }

  if (!configureWebPush()) {
    return NextResponse.json(
      { ok: false, error: 'VAPID keys are not configured', ...context },
      { status: 500 }
    );
  }

  // One send per slot per London day, even if a cron is retried.
  const dedupeKey = `${london.dateKey}:${slot}`;
  if (!forced && (await alreadySent(dedupeKey))) {
    return NextResponse.json({ ok: true, skipped: true, reason: 'Already sent this slot today', slot, ...context });
  }

  const outcome = await sendToAll(slot);
  if (!forced) await markSent(dedupeKey);

  return NextResponse.json({ ok: true, slot, ...outcome, ...context });
}

/** Manual send, for testing a specific slot. */
export async function POST(req: NextRequest) {
  if (!isAuthorised(req)) {
    return NextResponse.json({ ok: false, error: 'Unauthorised' }, { status: 401 });
  }
  if (!configureWebPush()) {
    return NextResponse.json({ ok: false, error: 'VAPID keys are not configured' }, { status: 500 });
  }
  let slot: Slot = 'morning';
  try {
    const body = await req.json();
    if (body?.slot === 'evening') slot = 'evening';
  } catch {
    // default to morning
  }
  const outcome = await sendToAll(slot);
  return NextResponse.json({ ok: true, slot, ...outcome });
}
