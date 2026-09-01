'use client';

import { useState, useEffect } from 'react';
import type { Milestone } from '@/lib/timeline';
import { isIOS, isStandalone } from '@/lib/push';

// ── Milestone banner ───────────────────────────────────────────────────────

/** Celebratory but restrained — a quiet accent, not confetti. */
export function MilestoneBanner({
  milestone, onDismiss,
}: { milestone: Milestone; onDismiss: () => void }) {
  const isPrompt = milestone.kind === 'prompt';
  const accent = isPrompt ? 'var(--amber)' : 'var(--teal)';
  const tint = isPrompt ? 'rgba(240,192,96,0.07)' : 'rgba(61,217,179,0.07)';
  const edge = isPrompt ? 'rgba(240,192,96,0.35)' : 'rgba(61,217,179,0.35)';

  return (
    <div
      className="fade-up"
      style={{
        margin: '12px 20px 4px', padding: '15px 16px',
        background: tint, border: `1.5px solid ${edge}`,
        borderRadius: 16, position: 'relative',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 11 }}>
        <span aria-hidden style={{ color: accent, flexShrink: 0, marginTop: 1 }}>
          {isPrompt ? (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} width={17} height={17}>
              <circle cx="12" cy="12" r="10" /><path d="M12 16v-4M12 8h.01" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} width={17} height={17}>
              <path d="M12 2l2.4 6.9H22l-6 4.3 2.3 7-6.3-4.5L5.7 20 8 13.2 2 8.9h7.6z" />
            </svg>
          )}
        </span>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontFamily: 'var(--serif)', fontSize: 17, color: accent, lineHeight: 1.2 }}>
            {milestone.title}
          </div>
          <div style={{ fontSize: 12.5, color: 'var(--text2)', marginTop: 5, lineHeight: 1.55 }}>
            {milestone.body}
          </div>
        </div>
        <button
          onClick={onDismiss}
          aria-label="Dismiss"
          style={{
            background: 'none', border: 'none', cursor: 'pointer',
            color: 'var(--text3)', padding: 2, flexShrink: 0, lineHeight: 1,
          }}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} width={15} height={15}>
            <path d="M18 6L6 18M6 6l12 12" />
          </svg>
        </button>
      </div>
    </div>
  );
}

// ── Check-in due banner ────────────────────────────────────────────────────

export function CheckInBanner({
  weekNumber, onOpen, onDismiss,
}: { weekNumber: number; onOpen: () => void; onDismiss: () => void }) {
  return (
    <div
      className="fade-up"
      style={{
        margin: '12px 20px 4px', padding: '15px 16px',
        background: 'var(--card)', border: '1.5px solid var(--border)',
        borderRadius: 16,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 11 }}>
        <span aria-hidden style={{ color: 'var(--teal)', flexShrink: 0, marginTop: 1 }}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} width={17} height={17}>
            <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
            <circle cx="12" cy="13" r="4" />
          </svg>
        </span>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontFamily: 'var(--serif)', fontSize: 17, color: 'var(--text)', lineHeight: 1.2 }}>
            Week {weekNumber} check-in
          </div>
          <div style={{ fontSize: 12.5, color: 'var(--text2)', marginTop: 5, lineHeight: 1.55 }}>
            Time for progress photos — face and arms — plus this week&apos;s ratings.
          </div>
          <div style={{ display: 'flex', gap: 8, marginTop: 11 }}>
            <button
              onClick={onOpen}
              style={{
                padding: '8px 15px', borderRadius: 10, border: 'none',
                background: 'var(--teal)', color: 'var(--bg)',
                fontFamily: 'var(--sans)', fontSize: 12.5, fontWeight: 600, cursor: 'pointer',
              }}
            >
              Start check-in
            </button>
            <button
              onClick={onDismiss}
              style={{
                padding: '8px 13px', borderRadius: 10,
                border: '1px solid var(--border)', background: 'transparent',
                color: 'var(--text2)', fontFamily: 'var(--sans)', fontSize: 12.5, cursor: 'pointer',
              }}
            >
              Later
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── iOS install instructions ───────────────────────────────────────────────

/**
 * Shown on iOS when the app is running in a browser tab rather than installed.
 * This is also the surface that explains why reminders are unavailable — iOS
 * only delivers web push to home-screen apps.
 */
export function InstallPrompt({ onDismiss }: { onDismiss?: () => void }) {
  const [show, setShow] = useState(false);

  useEffect(() => {
    setShow(isIOS() && !isStandalone());
  }, []);

  if (!show) return null;

  return (
    <div
      style={{
        margin: '12px 20px 4px', padding: '15px 16px',
        background: 'var(--card)', border: '1.5px solid var(--border)',
        borderRadius: 16,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 11 }}>
        <span aria-hidden style={{ color: 'var(--teal)', flexShrink: 0, marginTop: 1 }}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} width={17} height={17}>
            <path d="M12 3v13M7 8l5-5 5 5" />
            <path d="M5 21h14a2 2 0 0 0 2-2v-5" />
          </svg>
        </span>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontFamily: 'var(--serif)', fontSize: 17, color: 'var(--text)', lineHeight: 1.2 }}>
            Add to your home screen
          </div>
          <div style={{ fontSize: 12.5, color: 'var(--text2)', marginTop: 5, lineHeight: 1.6 }}>
            Tap <strong style={{ color: 'var(--text)' }}>Share</strong>, then{' '}
            <strong style={{ color: 'var(--text)' }}>Add to Home Screen</strong>. It opens full
            screen — and it is the only way iOS will deliver routine reminders.
          </div>
          {onDismiss && (
            <button
              onClick={onDismiss}
              style={{
                marginTop: 10, padding: '7px 13px', borderRadius: 10,
                border: '1px solid var(--border)', background: 'transparent',
                color: 'var(--text2)', fontFamily: 'var(--sans)', fontSize: 12.5, cursor: 'pointer',
              }}
            >
              Got it
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
