'use client';

import { useState, useEffect, useCallback } from 'react';
import dynamic from 'next/dynamic';
import BottomNav, { type Tab } from '@/components/BottomNav';
import { ToastProvider } from '@/components/Toast';
import { useAppState, useSteps, useCheckIns, useStats, usePhotos } from '@/lib/hooks';
import { scheduleLocalNotifications } from '@/lib/localNotifications';
import type { AppState } from '@/lib/types';

const TodayTab      = dynamic(() => import('@/components/tabs/TodayTab'), { ssr: false });
const RoutineTab    = dynamic(() => import('@/components/tabs/RoutineTab'), { ssr: false });
const ProductsTab   = dynamic(() => import('@/components/tabs/ProductsTab'), { ssr: false });
const ProgressTab   = dynamic(() => import('@/components/tabs/ProgressTab'), { ssr: false });
const CheckInTab    = dynamic(() => import('@/components/tabs/CheckInTab'), { ssr: false });
const Onboarding    = dynamic(() => import('@/components/Onboarding'), { ssr: false });
const SettingsSheet = dynamic(() => import('@/components/SettingsSheet'), { ssr: false });

function AppShell() {
  const [tab, setTab] = useState<Tab>('today');
  const [mounted, setMounted] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [statsKey, setStatsKey] = useState(0);
  const [photoKey, setPhotoKey] = useState(0);

  const { state, updateState } = useAppState();
  const { steps, loading, addStep, updateStep, removeStep } = useSteps();
  const { checkIns, save: saveCheckIn, remove: removeCheckIn, lastCheckInDate } = useCheckIns();
  const { photos, refresh: refreshPhotos } = usePhotos(photoKey);
  const stats = useStats(steps, state, statsKey);

  // Register the one service worker. Notification permission is deliberately
  // NOT requested here — iOS requires it to come from a user gesture, and
  // asking on load fails silently and burns the prompt.
  useEffect(() => {
    setMounted(true);
    if (!('serviceWorker' in navigator)) return;

    navigator.serviceWorker
      .register('/sw.js')
      .then(async () => {
        // Re-arm the local reminder fallback for the next 7 days on each launch.
        await scheduleLocalNotifications(7);
      })
      .catch(() => {
        // Offline support and reminders are both optional; the app works without.
      });
  }, []);

  const handleUpdateState = useCallback(
    (patch: Partial<AppState>) => { void updateState(patch); },
    [updateState]
  );

  const bumpStats = useCallback(() => setStatsKey(k => k + 1), []);
  const bumpPhotos = useCallback(() => {
    setPhotoKey(k => k + 1);
    void refreshPhotos();
  }, [refreshPhotos]);

  if (!mounted || state === null) return <Splash />;

  if (!state.onboardingComplete) {
    return <Onboarding onComplete={patch => handleUpdateState(patch)} />;
  }

  return (
    <div
      style={{
        display: 'flex', flexDirection: 'column',
        height: '100dvh', maxWidth: 430, margin: '0 auto',
        position: 'relative', overflow: 'hidden',
      }}
    >
      {/* Settings */}
      <button
        onClick={() => setSettingsOpen(true)}
        aria-label="Settings"
        style={{
          position: 'fixed', top: 'calc(var(--safe-top) + 14px)', right: 16,
          zIndex: 150, width: 32, height: 32, borderRadius: '50%',
          background: 'rgba(26,43,39,0.75)', border: '1px solid var(--border)',
          backdropFilter: 'blur(10px)', WebkitBackdropFilter: 'blur(10px)',
          color: 'var(--text2)', display: 'flex', alignItems: 'center',
          justifyContent: 'center', cursor: 'pointer',
        }}
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} width={16} height={16}>
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
        </svg>
      </button>

      {loading ? (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 1 }}>
          <Spinner />
        </div>
      ) : (
        <>
          {tab === 'today' && (
            <TodayTab
              steps={steps}
              state={state}
              streak={stats.streak}
              weekPct={stats.weekPct}
              lastCheckInDate={lastCheckInDate}
              onToggle={bumpStats}
              onUpdateState={handleUpdateState}
              onGoToCheckIn={() => setTab('checkin')}
            />
          )}
          {tab === 'routine' && (
            <RoutineTab
              steps={steps}
              state={state}
              onAdd={addStep}
              onUpdate={updateStep}
              onDelete={removeStep}
            />
          )}
          {tab === 'products' && <ProductsTab state={state} />}
          {tab === 'progress' && (
            <ProgressTab
              state={state}
              stats={stats}
              checkIns={checkIns}
              photos={photos}
              onGoToCheckIn={() => setTab('checkin')}
            />
          )}
          {tab === 'checkin' && (
            <CheckInTab
              checkIns={checkIns}
              photos={photos}
              onSave={saveCheckIn}
              onDelete={id => { void removeCheckIn(id); bumpPhotos(); }}
              onPhotosChanged={bumpPhotos}
            />
          )}
        </>
      )}

      <BottomNav active={tab} onChange={setTab} />

      {settingsOpen && (
        <SettingsSheet
          state={state}
          onUpdateState={handleUpdateState}
          onClose={() => setSettingsOpen(false)}
        />
      )}
    </div>
  );
}

function Spinner() {
  return (
    <div
      style={{
        width: 28, height: 28, border: '2px solid var(--teal)',
        borderTopColor: 'transparent', borderRadius: '50%',
        animation: 'spin 0.8s linear infinite',
      }}
    />
  );
}

function Splash() {
  return (
    <div
      style={{
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        height: '100dvh', background: 'var(--bg)',
      }}
    >
      <Spinner />
    </div>
  );
}

export default function Page() {
  return (
    <ToastProvider>
      <AppShell />
    </ToastProvider>
  );
}
