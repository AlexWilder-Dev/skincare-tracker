'use client';

import { useState } from 'react';
import type { AppState } from '@/lib/types';
import { exportData, importData } from '@/lib/db';
import { exportPhotosZip } from '@/lib/photos';
import { downloadJSON, downloadBlob, todayKey, formatDayKey } from '@/lib/utils';
import { displayDay } from '@/lib/timeline';
import EnableReminders from './EnableReminders';
import { useToast } from './Toast';

interface Props {
  state: AppState;
  onUpdateState: (patch: Partial<AppState>) => void;
  onClose: () => void;
}

export default function SettingsSheet({ state, onUpdateState, onClose }: Props) {
  const [busy, setBusy] = useState<string | null>(null);
  const { showToast } = useToast();
  const today = todayKey();

  const handleExportJson = async () => {
    setBusy('json');
    try {
      const json = await exportData();
      downloadJSON(json, `skin-backup-${today}.json`);
      showToast('Backup downloaded');
    } catch {
      showToast('Could not export');
    }
    setBusy(null);
  };

  const handleExportPhotos = async () => {
    setBusy('photos');
    try {
      const { blob, count } = await exportPhotosZip();
      if (count === 0) {
        showToast('No photos to export');
      } else {
        downloadBlob(blob, `skin-photos-${today}.zip`);
        showToast(`${count} photo${count === 1 ? '' : 's'} exported`);
      }
    } catch {
      showToast('Could not export photos');
    }
    setBusy(null);
  };

  const handleImport = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json,application/json';
    input.onchange = async e => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) return;
      try {
        await importData(await file.text());
        showToast('Data imported — reloading');
        setTimeout(() => window.location.reload(), 800);
      } catch {
        showToast('Import failed — invalid file');
      }
    };
    input.click();
  };

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed', inset: 0, zIndex: 300,
        background: 'rgba(0,0,0,0.66)',
        backdropFilter: 'blur(4px)', WebkitBackdropFilter: 'blur(4px)',
        display: 'flex', alignItems: 'flex-end', justifyContent: 'center',
      }}
    >
      <div
        onClick={e => e.stopPropagation()}
        className="fade-up"
        style={{
          width: '100%', maxWidth: 430,
          background: 'var(--bg2)', border: '1.5px solid var(--border)',
          borderRadius: '24px 24px 0 0',
          maxHeight: '88dvh', display: 'flex', flexDirection: 'column',
        }}
      >
        {/* Header */}
        <div
          style={{
            padding: '20px 20px 14px', borderBottom: '1px solid var(--border)',
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            flexShrink: 0,
          }}
        >
          <h2 style={{ fontFamily: 'var(--serif)', fontSize: 22, color: 'var(--text)' }}>Settings</h2>
          <button
            onClick={onClose}
            aria-label="Close settings"
            style={{
              width: 30, height: 30, borderRadius: '50%',
              background: 'var(--bg3)', border: '1px solid var(--border)',
              color: 'var(--text2)', display: 'flex', alignItems: 'center',
              justifyContent: 'center', cursor: 'pointer',
            }}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} width={15} height={15}>
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div
          style={{
            overflowY: 'auto', padding: '18px 20px calc(24px + var(--safe-bottom))',
            display: 'flex', flexDirection: 'column', gap: 22,
          }}
        >
          {/* Timeline */}
          <Section title="Timeline">
            <DateField
              label="Routine start date"
              hint={
                state.routineStartDate
                  ? `Day ${displayDay(state.routineStartDate, today)} · started ${formatDayKey(state.routineStartDate)}`
                  : 'Not set — products stay locked until this is set'
              }
              value={state.routineStartDate ?? ''}
              onChange={v => onUpdateState({ routineStartDate: v || null })}
            />
            <div style={{ fontSize: 11, color: 'var(--text3)', lineHeight: 1.55, marginTop: -2 }}>
              Changing this recalculates what has unlocked. Setting it in the past unlocks
              anything you have already passed.
            </div>

            <DateField
              label="Minoxidil start date"
              hint={
                state.minoxidilStartDate
                  ? `Day ${displayDay(state.minoxidilStartDate, today)} · started ${formatDayKey(state.minoxidilStartDate)}`
                  : 'Not set — tracked independently of the skincare timeline'
              }
              value={state.minoxidilStartDate ?? ''}
              onChange={v => onUpdateState({ minoxidilStartDate: v || null })}
            />
          </Section>

          {/* Reminders */}
          <Section title="Reminders">
            <EnableReminders onChange={enabled => onUpdateState({ pushEnabled: enabled })} />
          </Section>

          {/* Data */}
          <Section title="Data">
            <Row
              label="Export data"
              sub="Routine, completions and check-ins as JSON. Photos are not included."
              action="Export"
              onClick={handleExportJson}
              busy={busy === 'json'}
            />
            <Row
              label="Export photos"
              sub="All progress photos as a zip, foldered by face and arms."
              action="Export"
              onClick={handleExportPhotos}
              busy={busy === 'photos'}
            />
            <Row
              label="Import backup"
              sub="Restore from a JSON export. This replaces current data."
              action="Import"
              onClick={handleImport}
            />
          </Section>

          <div style={{ fontSize: 10.5, color: 'var(--text3)', lineHeight: 1.6, textAlign: 'center' }}>
            All data is stored on this device in IndexedDB.
            <br />
            Nothing is uploaded except the notification subscription.
          </div>
        </div>
      </div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <div
        style={{
          fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.7px',
          color: 'var(--text3)', fontWeight: 600, marginBottom: 11,
        }}
      >
        {title}
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 13 }}>{children}</div>
    </div>
  );
}

function DateField({
  label, hint, value, onChange,
}: { label: string; hint: string; value: string; onChange: (v: string) => void }) {
  return (
    <div>
      <label style={{ fontSize: 12.5, color: 'var(--text)', fontWeight: 500, display: 'block', marginBottom: 7 }}>
        {label}
      </label>
      <input
        type="date"
        value={value}
        max="2100-12-31"
        onChange={e => onChange(e.target.value)}
        style={{
          width: '100%', background: 'var(--bg3)', border: '1.5px solid var(--border)',
          borderRadius: 12, padding: '11px 13px', color: 'var(--text)',
          fontFamily: 'var(--sans)', fontSize: 14, outline: 'none',
          WebkitAppearance: 'none', appearance: 'none',
        }}
      />
      <div style={{ fontSize: 11, color: 'var(--text3)', marginTop: 6 }}>{hint}</div>
    </div>
  );
}

function Row({
  label, sub, action, onClick, busy,
}: { label: string; sub: string; action: string; onClick: () => void; busy?: boolean }) {
  return (
    <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 13, color: 'var(--text)', fontWeight: 500 }}>{label}</div>
        <div style={{ fontSize: 11, color: 'var(--text3)', marginTop: 3, lineHeight: 1.5 }}>{sub}</div>
      </div>
      <button
        onClick={onClick}
        disabled={busy}
        style={{
          flexShrink: 0, padding: '8px 15px', borderRadius: 10,
          border: '1px solid var(--border)', background: 'var(--bg3)',
          color: busy ? 'var(--text3)' : 'var(--teal)',
          fontFamily: 'var(--sans)', fontSize: 12.5, fontWeight: 500,
          cursor: busy ? 'default' : 'pointer',
        }}
      >
        {busy ? '…' : action}
      </button>
    </div>
  );
}
