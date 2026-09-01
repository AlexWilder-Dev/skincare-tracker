'use client';

import { useState, useEffect, useCallback } from 'react';
import { getPushStatus, enablePush, disablePush, sendTestNotification, type PushStatus } from '@/lib/push';
import { scheduleLocalNotifications, clearLocalNotifications } from '@/lib/localNotifications';
import { useToast } from './Toast';

interface Props {
  /** Called when the subscription state changes, so app state can be saved. */
  onChange?: (enabled: boolean) => void;
  /** Compact rendering for the post-onboarding screen. */
  variant?: 'card' | 'inline';
}

/**
 * "Enable reminders" control.
 *
 * Only ever rendered as an actionable button when the app is installed and
 * permission has not already been granted — on iOS, asking from a browser tab
 * produces a permission that can never deliver anything. Permission is
 * requested directly inside the click handler, never on mount.
 */
export default function EnableReminders({ onChange, variant = 'card' }: Props) {
  const [status, setStatus] = useState<PushStatus | null>(null);
  const [busy, setBusy] = useState(false);
  const { showToast } = useToast();

  const refresh = useCallback(async () => {
    setStatus(await getPushStatus());
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  const handleEnable = useCallback(async () => {
    setBusy(true);
    // enablePush requests permission synchronously off this gesture.
    const result = await enablePush();
    if (result.ok) {
      // Arm the local fallback too, in case cron push does not reach.
      await scheduleLocalNotifications(7);
      showToast('Reminders on — 8am and 8pm');
      onChange?.(true);
    } else {
      showToast(result.message ?? 'Could not enable reminders');
      onChange?.(false);
    }
    await refresh();
    setBusy(false);
  }, [onChange, refresh, showToast]);

  const handleDisable = useCallback(async () => {
    setBusy(true);
    await disablePush();
    await clearLocalNotifications();
    showToast('Reminders off');
    onChange?.(false);
    await refresh();
    setBusy(false);
  }, [onChange, refresh, showToast]);

  const handleTest = useCallback(async () => {
    const ok = await sendTestNotification();
    showToast(ok ? 'Test notification sent' : 'Could not send a test notification');
  }, [showToast]);

  if (!status) return null;

  // Installed and already subscribed.
  if (status.support === 'ready' && status.subscribed && status.permission === 'granted') {
    if (variant === 'inline') {
      return <StatusLine tone="good" text="Reminders are on — 8am and 8pm." />;
    }
    return (
      <Wrapper>
        <StatusLine tone="good" text="Reminders are on — 8am and 8pm, UK time." />
        <div style={{ display: 'flex', gap: 8, marginTop: 11 }}>
          <SmallBtn onClick={handleTest} disabled={busy}>Send a test</SmallBtn>
          <SmallBtn onClick={handleDisable} disabled={busy} tone="muted">Turn off</SmallBtn>
        </div>
      </Wrapper>
    );
  }

  // Blocked at the OS level — nothing the app can do but explain.
  if (status.support === 'denied') {
    return (
      <Wrapper>
        <StatusLine
          tone="muted"
          text="Notifications are blocked for this app. Re-enable them in iOS Settings › Notifications, then come back."
        />
      </Wrapper>
    );
  }

  // iOS in a browser tab. Asking here would be a silent no-op, so we don't.
  if (status.support === 'needs-install') {
    return (
      <Wrapper>
        <StatusLine
          tone="muted"
          text="Add the app to your home screen to turn on reminders — iOS only delivers notifications to installed apps."
        />
      </Wrapper>
    );
  }

  if (status.support === 'unsupported') {
    return (
      <Wrapper>
        <StatusLine tone="muted" text="This browser cannot deliver reminders. Everything else works as normal." />
      </Wrapper>
    );
  }

  // Installed, permission not yet granted — the actionable case.
  const button = (
    <button
      onClick={handleEnable}
      disabled={busy}
      style={{
        width: variant === 'inline' ? 'auto' : '100%',
        padding: variant === 'inline' ? '12px 26px' : '13px 16px',
        background: busy ? 'var(--bg3)' : 'var(--teal)',
        color: busy ? 'var(--text3)' : 'var(--bg)',
        border: 'none', borderRadius: 14,
        fontFamily: 'var(--sans)', fontSize: 14, fontWeight: 600,
        cursor: busy ? 'default' : 'pointer', letterSpacing: '0.2px',
        display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 8,
      }}
    >
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} width={15} height={15}>
        <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
        <path d="M13.73 21a2 2 0 0 1-3.46 0" />
      </svg>
      {busy ? 'Just a moment…' : 'Enable reminders'}
    </button>
  );

  if (variant === 'inline') return button;

  return (
    <Wrapper>
      <div style={{ fontSize: 12.5, color: 'var(--text2)', lineHeight: 1.55, marginBottom: 11 }}>
        A nudge at 8am and 8pm, UK time. You can turn it off at any point.
      </div>
      {button}
    </Wrapper>
  );
}

function Wrapper({ children }: { children: React.ReactNode }) {
  return <div>{children}</div>;
}

function StatusLine({ tone, text }: { tone: 'good' | 'muted'; text: string }) {
  return (
    <div
      style={{
        fontSize: 12.5, lineHeight: 1.55,
        color: tone === 'good' ? 'var(--teal)' : 'var(--text2)',
      }}
    >
      {text}
    </div>
  );
}

function SmallBtn({
  children, onClick, disabled, tone,
}: { children: React.ReactNode; onClick: () => void; disabled?: boolean; tone?: 'muted' }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      style={{
        padding: '8px 14px', borderRadius: 10,
        border: '1px solid var(--border)',
        background: 'var(--bg2)',
        color: tone === 'muted' ? 'var(--text3)' : 'var(--text2)',
        fontFamily: 'var(--sans)', fontSize: 12.5, cursor: disabled ? 'default' : 'pointer',
      }}
    >
      {children}
    </button>
  );
}
