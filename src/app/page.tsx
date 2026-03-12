'use client';

import { useState, useEffect, useCallback } from 'react';
import dynamic from 'next/dynamic';
import BottomNav from '@/components/BottomNav';
import { ToastProvider, useToast } from '@/components/Toast';
import { useAppState, useSteps, useCheckIns, useStats } from '@/lib/hooks';
import { exportData, importData } from '@/lib/db';
import { downloadJSON, getDefaultPhase } from '@/lib/utils';

const TodayTab   = dynamic(() => import('@/components/tabs/TodayTab'),   { ssr: false });
const RoutineTab = dynamic(() => import('@/components/tabs/RoutineTab'),  { ssr: false });
const CheckInTab = dynamic(() => import('@/components/tabs/CheckInTab'),  { ssr: false });
const Onboarding = dynamic(() => import('@/components/Onboarding'),       { ssr: false });

type Tab = 'today' | 'routine' | 'checkin';

function AppShell() {
  const [tab, setTab] = useState<Tab>('today');
  const [mounted, setMounted] = useState(false);
  const { state, updateState } = useAppState();
  const { steps, morningSteps, eveningSteps, loading, addStep, updateStep, removeStep } = useSteps();
  const { checkIns, save: saveCheckIn, remove: removeCheckIn } = useCheckIns();
  const { streak, weekCount } = useStats();
  const { showToast } = useToast();

  // Mount + service worker registration
  useEffect(() => {
    setMounted(true);
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    }

    // iOS / Web Push notification setup
    // On iOS 16.4+ PWA the Notifications API exists — request permission after a delay
    if (typeof window !== 'undefined' && 'Notification' in window) {
      const request = () => {
        if ((Notification as any).permission === 'default') {
          (Notification as any).requestPermission().then((p: string) => {
            if (p === 'granted') showToast('Reminders enabled ✓');
          });
        }
      };
      const timer = setTimeout(request, 3000);
      return () => clearTimeout(timer);
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const handleExport = async () => {
    const json = await exportData();
    downloadJSON(json, `skin-backup-${new Date().toISOString().slice(0, 10)}.json`);
    showToast('Backup downloaded ✓');
  };

  const handleImport = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.onchange = async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) return;
      try {
        await importData(await file.text());
        showToast('Data imported — reloading…');
        setTimeout(() => window.location.reload(), 800);
      } catch {
        showToast('Import failed — invalid file');
      }
    };
    input.click();
  };

  if (!mounted || state === null) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100dvh', background: 'var(--bg)' }}>
        <div style={{ width: 32, height: 32, border: '2px solid var(--teal)', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }

  if (!state.onboardingComplete) {
    return <Onboarding onComplete={() => updateState({ onboardingComplete: true })} />;
  }

  const allSteps = [...morningSteps, ...eveningSteps];

  return (
    <div style={{
      display: 'flex', flexDirection: 'column',
      height: '100dvh', maxWidth: 430, margin: '0 auto',
      position: 'relative', overflow: 'hidden',
    }}>
      {/* Export/Import menu — hidden tap target in top-right for power users */}
      <div style={{ position: 'fixed', top: 'var(--safe-top)', right: 0, zIndex: 150, display: 'flex', gap: 2, padding: '12px 12px 0' }}>
        <button
          onClick={handleExport}
          title="Export backup"
          style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text3)', fontSize: 10, fontFamily: 'var(--sans)', padding: '4px 6px', borderRadius: 6 }}
        >
          ↓ Backup
        </button>
        <button
          onClick={handleImport}
          title="Import backup"
          style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text3)', fontSize: 10, fontFamily: 'var(--sans)', padding: '4px 6px', borderRadius: 6 }}
        >
          ↑ Restore
        </button>
      </div>

      {/* Screens */}
      {!loading && (
        <>
          {tab === 'today' && (
            <TodayTab steps={allSteps} streak={streak} weekCount={weekCount} />
          )}
          {tab === 'routine' && (
            <RoutineTab steps={allSteps} onAdd={addStep} onUpdate={updateStep} onDelete={removeStep} />
          )}
          {tab === 'checkin' && (
            <CheckInTab checkIns={checkIns} onSave={saveCheckIn} onDelete={removeCheckIn} />
          )}
        </>
      )}

      {loading && (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 1 }}>
          <div style={{ width: 28, height: 28, border: '2px solid var(--teal)', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
        </div>
      )}

      <BottomNav active={tab} onChange={setTab} />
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
