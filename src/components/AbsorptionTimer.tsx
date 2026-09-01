'use client';

import { useState, useEffect, useRef, useCallback } from 'react';

const DURATION = 60; // seconds

/**
 * Optional 60-second absorption countdown, offered after azelaic acid.
 * Entirely opt-in: the routine never blocks on it.
 */
export default function AbsorptionTimer({ label = 'Absorb 60s' }: { label?: string }) {
  const [remaining, setRemaining] = useState<number | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const endsAtRef = useRef<number>(0);

  const stop = useCallback(() => {
    if (intervalRef.current) clearInterval(intervalRef.current);
    intervalRef.current = null;
    setRemaining(null);
  }, []);

  useEffect(() => () => { if (intervalRef.current) clearInterval(intervalRef.current); }, []);

  const start = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    if (intervalRef.current) { stop(); return; }

    // Track an absolute end time so backgrounding the app does not slow the
    // countdown down the way an interval-decremented counter would.
    endsAtRef.current = Date.now() + DURATION * 1000;
    setRemaining(DURATION);

    intervalRef.current = setInterval(() => {
      const left = Math.max(0, Math.round((endsAtRef.current - Date.now()) / 1000));
      setRemaining(left);
      if (left <= 0) {
        if (intervalRef.current) clearInterval(intervalRef.current);
        intervalRef.current = null;
        if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
          navigator.vibrate?.([100, 50, 100]);
        }
        setTimeout(() => setRemaining(null), 1600);
      }
    }, 250);
  }, [stop]);

  const running = remaining !== null && remaining > 0;
  const done = remaining === 0;
  const pct = remaining === null ? 0 : ((DURATION - remaining) / DURATION) * 100;

  return (
    <button
      onClick={start}
      aria-label={running ? `Absorption timer, ${remaining} seconds left` : 'Start 60 second absorption timer'}
      style={{
        position: 'relative',
        overflow: 'hidden',
        marginTop: 8,
        padding: '7px 12px',
        borderRadius: 10,
        border: `1px solid ${done ? 'var(--teal)' : running ? 'var(--teal-dim)' : 'var(--border)'}`,
        background: running ? 'rgba(61,217,179,0.08)' : 'var(--bg2)',
        color: done || running ? 'var(--teal)' : 'var(--text2)',
        fontFamily: 'var(--sans)',
        fontSize: 11,
        fontWeight: 500,
        cursor: 'pointer',
        display: 'inline-flex',
        alignItems: 'center',
        gap: 7,
        letterSpacing: '0.2px',
        transition: 'all 0.2s',
      }}
    >
      {running && (
        <span
          aria-hidden
          style={{
            position: 'absolute', left: 0, top: 0, bottom: 0,
            width: `${pct}%`, background: 'rgba(61,217,179,0.14)',
            transition: 'width 0.25s linear',
          }}
        />
      )}
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} width={13} height={13} style={{ position: 'relative' }}>
        <circle cx="12" cy="13" r="8" />
        <path d="M12 9v4l2 2M9 2h6" />
      </svg>
      <span style={{ position: 'relative' }}>
        {done ? 'Absorbed — next step' : running ? `${remaining}s` : label}
      </span>
    </button>
  );
}
