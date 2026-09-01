'use client';

import { useState, useEffect } from 'react';
import { todayKey, formatDayKey } from '@/lib/utils';
import { isIOS, isStandalone } from '@/lib/push';
import EnableReminders from './EnableReminders';
import type { AppState } from '@/lib/types';

interface Props {
  onComplete: (patch: Partial<AppState>) => void;
}

type Stage = 'welcome' | 'start-date' | 'reminders';

export default function Onboarding({ onComplete }: Props) {
  const [stage, setStage] = useState<Stage>('welcome');
  const [startDate, setStartDate] = useState(todayKey());
  const [minoxidilDate, setMinoxidilDate] = useState('');
  const [installed, setInstalled] = useState(true);
  const [ios, setIos] = useState(false);

  useEffect(() => {
    setInstalled(isStandalone());
    setIos(isIOS());
  }, []);

  const finish = () => {
    onComplete({
      onboardingComplete: true,
      routineStartDate: startDate || todayKey(),
      minoxidilStartDate: minoxidilDate || null,
    });
  };

  return (
    <div
      style={{
        position: 'fixed', inset: 0, background: 'var(--bg)', zIndex: 500,
        display: 'flex', flexDirection: 'column',
        padding: 'calc(var(--safe-top) + 32px) 28px calc(var(--safe-bottom) + 28px)',
        overflowY: 'auto',
        // Matches the main shell so onboarding does not stretch on wide screens.
        maxWidth: 430, margin: '0 auto',
      }}
    >
      {stage === 'welcome' && (
        <div className="fade-up" style={{ margin: 'auto 0', textAlign: 'center' }}>
          <div style={{ fontFamily: 'var(--serif)', fontSize: 52, color: 'var(--teal)', lineHeight: 1 }}>
            skin.
          </div>
          <div
            style={{
              fontSize: 14, color: 'var(--text2)', marginTop: 8, marginBottom: 36,
              fontWeight: 300, letterSpacing: '0.5px',
            }}
          >
            science-based. no fuss.
          </div>
          <p style={{ fontSize: 14, color: 'var(--text2)', lineHeight: 1.75, maxWidth: 320, margin: '0 auto 36px' }}>
            A guided routine for rosacea, sebaceous filaments and overall skin health.
            Products unlock as your skin builds tolerance, rather than all at once.
          </p>
          <PrimaryButton onClick={() => setStage('start-date')}>Get started</PrimaryButton>
        </div>
      )}

      {stage === 'start-date' && (
        <div className="fade-up" style={{ margin: 'auto 0' }}>
          <h1 style={{ fontFamily: 'var(--serif)', fontSize: 28, color: 'var(--text)', lineHeight: 1.15 }}>
            When are you <span style={{ color: 'var(--teal)' }}>starting</span>?
          </h1>
          <p style={{ fontSize: 13.5, color: 'var(--text2)', lineHeight: 1.7, marginTop: 12, marginBottom: 26 }}>
            This sets your timeline. Retinol unlocks on day 15, once your skin has had two
            weeks to settle. You can change this later in settings.
          </p>

          <Label>Routine start date</Label>
          <DateInput value={startDate} onChange={setStartDate} />
          <Hint>
            {startDate
              ? `Day 1 is ${formatDayKey(startDate)}. Retinol unlocks on day 15.`
              : 'Pick a date to begin.'}
          </Hint>

          <div style={{ height: 22 }} />

          <Label>Minoxidil start date <span style={{ color: 'var(--text3)', fontWeight: 400 }}>(optional)</span></Label>
          <DateInput value={minoxidilDate} onChange={setMinoxidilDate} />
          <Hint>Tracked on its own timeline, separate from your skincare.</Hint>

          <div style={{ marginTop: 30, display: 'flex', gap: 10 }}>
            <SecondaryButton onClick={() => setStage('welcome')}>Back</SecondaryButton>
            <PrimaryButton onClick={() => setStage('reminders')} grow>Continue</PrimaryButton>
          </div>
        </div>
      )}

      {stage === 'reminders' && (
        <div className="fade-up" style={{ margin: 'auto 0' }}>
          <h1 style={{ fontFamily: 'var(--serif)', fontSize: 28, color: 'var(--text)', lineHeight: 1.15 }}>
            Two <span style={{ color: 'var(--teal)' }}>nudges</span> a day
          </h1>
          <p style={{ fontSize: 13.5, color: 'var(--text2)', lineHeight: 1.7, marginTop: 12, marginBottom: 24 }}>
            A reminder at 8am and 8pm, UK time. Optional — the app works exactly the same
            without them.
          </p>

          {ios && !installed ? (
            <div
              style={{
                padding: 16, borderRadius: 16,
                background: 'var(--card)', border: '1.5px solid var(--border)',
              }}
            >
              <div style={{ fontSize: 13, color: 'var(--text)', fontWeight: 500, marginBottom: 8 }}>
                Add to your home screen first
              </div>
              <div style={{ fontSize: 12.5, color: 'var(--text2)', lineHeight: 1.65 }}>
                Tap <strong style={{ color: 'var(--text)' }}>Share</strong>, then{' '}
                <strong style={{ color: 'var(--text)' }}>Add to Home Screen</strong>. iOS only
                delivers notifications to installed apps — you can turn them on from settings
                once you have.
              </div>
            </div>
          ) : (
            <div
              style={{
                padding: 16, borderRadius: 16,
                background: 'var(--card)', border: '1.5px solid var(--border)',
              }}
            >
              <EnableReminders />
            </div>
          )}

          <div style={{ marginTop: 30, display: 'flex', gap: 10 }}>
            <SecondaryButton onClick={() => setStage('start-date')}>Back</SecondaryButton>
            <PrimaryButton onClick={finish} grow>Start my routine</PrimaryButton>
          </div>

          <div style={{ fontSize: 11, color: 'var(--text3)', marginTop: 16, textAlign: 'center', lineHeight: 1.6 }}>
            You can change all of this later in settings.
          </div>
        </div>
      )}
    </div>
  );
}

// ── Bits ───────────────────────────────────────────────────────────────────

function Label({ children }: { children: React.ReactNode }) {
  return (
    <label style={{ fontSize: 12.5, color: 'var(--text)', fontWeight: 500, display: 'block', marginBottom: 8 }}>
      {children}
    </label>
  );
}

function Hint({ children }: { children: React.ReactNode }) {
  return <div style={{ fontSize: 11.5, color: 'var(--text3)', marginTop: 7, lineHeight: 1.5 }}>{children}</div>;
}

function DateInput({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <input
      type="date"
      value={value}
      onChange={e => onChange(e.target.value)}
      style={{
        width: '100%', background: 'var(--bg3)', border: '1.5px solid var(--border)',
        borderRadius: 12, padding: '13px 14px', color: 'var(--text)',
        fontFamily: 'var(--sans)', fontSize: 15, outline: 'none',
        WebkitAppearance: 'none', appearance: 'none',
      }}
    />
  );
}

function PrimaryButton({
  children, onClick, grow,
}: { children: React.ReactNode; onClick: () => void; grow?: boolean }) {
  return (
    <button
      onClick={onClick}
      style={{
        flex: grow ? 2 : undefined,
        padding: '15px 40px', background: 'var(--teal)', color: 'var(--bg)',
        border: 'none', borderRadius: 50, fontFamily: 'var(--sans)',
        fontSize: 15, fontWeight: 600, cursor: 'pointer', letterSpacing: '0.4px',
      }}
    >
      {children}
    </button>
  );
}

function SecondaryButton({ children, onClick }: { children: React.ReactNode; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      style={{
        flex: 1, padding: '15px 20px', background: 'transparent',
        color: 'var(--text2)', border: '1.5px solid var(--border)',
        borderRadius: 50, fontFamily: 'var(--sans)', fontSize: 15,
        fontWeight: 500, cursor: 'pointer',
      }}
    >
      {children}
    </button>
  );
}
