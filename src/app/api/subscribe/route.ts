import { NextRequest, NextResponse } from 'next/server';
import { addSubscription, removeSubscription, readSubscriptions } from '@/lib/subscriptions';

// web-push and the Blob SDK both need Node APIs; this cannot run on the edge.
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

interface SubscribeBody {
  subscription?: {
    endpoint?: string;
    keys?: { p256dh?: string; auth?: string };
  };
  timeZone?: string;
  userAgent?: string;
}

/** Store a PushSubscription so the cron handler can reach this device later. */
export async function POST(req: NextRequest) {
  let body: SubscribeBody;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid JSON body' }, { status: 400 });
  }

  const sub = body.subscription;
  const endpoint = sub?.endpoint;
  const p256dh = sub?.keys?.p256dh;
  const auth = sub?.keys?.auth;

  if (!endpoint || !p256dh || !auth) {
    return NextResponse.json(
      { ok: false, error: 'subscription.endpoint and subscription.keys are required' },
      { status: 400 }
    );
  }

  if (!/^https:\/\//.test(endpoint)) {
    return NextResponse.json({ ok: false, error: 'endpoint must be https' }, { status: 400 });
  }

  try {
    const count = await addSubscription({
      endpoint,
      keys: { p256dh, auth },
      timeZone: body.timeZone || 'Europe/London',
      userAgent: body.userAgent,
      createdAt: new Date().toISOString(),
    });
    return NextResponse.json({ ok: true, count });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Could not store subscription' },
      { status: 500 }
    );
  }
}

/** Remove a subscription (called when the user turns reminders off). */
export async function DELETE(req: NextRequest) {
  let endpoint: string | undefined;
  try {
    ({ endpoint } = await req.json());
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid JSON body' }, { status: 400 });
  }
  if (!endpoint) {
    return NextResponse.json({ ok: false, error: 'endpoint is required' }, { status: 400 });
  }
  try {
    const count = await removeSubscription(endpoint);
    return NextResponse.json({ ok: true, count });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Could not remove subscription' },
      { status: 500 }
    );
  }
}

/** Count only — never returns endpoints or keys. */
export async function GET() {
  try {
    const subs = await readSubscriptions();
    return NextResponse.json({ ok: true, count: subs.length });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Could not read subscriptions' },
      { status: 500 }
    );
  }
}
