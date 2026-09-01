import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

/** Diagnostic endpoint — proves API routes are reachable (i.e. no static export). */
export async function GET() {
  return NextResponse.json({
    ok: true,
    runtime: 'nodejs',
    time: new Date().toISOString(),
    londonTime: new Date().toLocaleString('en-GB', { timeZone: 'Europe/London' }),
  });
}
