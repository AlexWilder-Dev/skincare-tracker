'use client';

import { useState } from 'react';
import { freqLabel, generateId, todayKey } from '@/lib/utils';
import { AVOID_ITEMS } from '@/lib/products';
import { isStepUnlocked, daysUntilUnlock } from '@/lib/timeline';
import type { RoutineStep, Phase, Freq, AppState } from '@/lib/types';
import { useToast } from '../Toast';

const FREQS: { value: Freq; label: string }[] = [
  { value: 'daily', label: 'Daily' },
  { value: '2x-week', label: 'Tue & Fri' },
  { value: '3x-week', label: '3x per week' },
  { value: 'weekly', label: 'Weekly' },
  { value: 'as-needed', label: 'As needed' },
];

const PHASES: { value: Phase; label: string }[] = [
  { value: 'morning', label: 'Morning' },
  { value: 'evening', label: 'Evening' },
  { value: 'body', label: 'Body' },
  { value: 'minoxidil', label: 'Minoxidil' },
];

interface ModalState {
  open: boolean;
  editId: string | null;
  name: string; product: string; note: string;
  phase: Phase; freq: Freq;
}

const EMPTY_MODAL: ModalState = {
  open: false, editId: null,
  name: '', product: '', note: '', phase: 'morning', freq: 'daily',
};

interface Props {
  steps: RoutineStep[];
  state: AppState;
  onAdd: (s: RoutineStep) => void;
  onUpdate: (s: RoutineStep) => void;
  onDelete: (id: string) => void;
}

export default function RoutineTab({ steps, state, onAdd, onUpdate, onDelete }: Props) {
  const [modal, setModal] = useState<ModalState>(EMPTY_MODAL);
  const { showToast } = useToast();
  const today = todayKey();

  const byPhase = (p: Phase) => steps.filter(s => s.phase === p).sort((a, b) => a.order - b.order);

  const openAdd = (phase: Phase) => setModal({ ...EMPTY_MODAL, open: true, phase });
  const openEdit = (s: RoutineStep) =>
    setModal({
      open: true, editId: s.id, name: s.name, product: s.product,
      note: s.note ?? '', phase: s.phase, freq: s.freq,
    });
  const closeModal = () => setModal(EMPTY_MODAL);

  const handleSave = () => {
    if (!modal.name.trim()) { showToast('Give the step a name'); return; }
    if (modal.editId) {
      const existing = steps.find(s => s.id === modal.editId)!;
      onUpdate({
        ...existing,
        name: modal.name, product: modal.product, note: modal.note,
        phase: modal.phase, freq: modal.freq,
      });
      showToast('Step updated');
    } else {
      const maxOrder = steps
        .filter(s => s.phase === modal.phase)
        .reduce((m, s) => Math.max(m, s.order), -1);
      onAdd({
        id: generateId(), name: modal.name, product: modal.product, note: modal.note,
        phase: modal.phase, freq: modal.freq, order: maxOrder + 1, createdAt: Date.now(),
      });
      showToast('Step added');
    }
    closeModal();
  };

  const set = (key: keyof ModalState, val: string) => setModal(m => ({ ...m, [key]: val }));

  const sections: { phase: Phase; title: string }[] = [
    { phase: 'morning', title: 'Morning' },
    { phase: 'evening', title: 'Evening' },
    { phase: 'body', title: 'Body' },
    { phase: 'minoxidil', title: 'Minoxidil' },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <div
        style={{
          padding: 'calc(var(--safe-top) + 16px) 20px 16px',
          background: 'var(--bg)', borderBottom: '1px solid var(--border)', flexShrink: 0,
        }}
      >
        <h1 style={{ fontFamily: 'var(--serif)', fontSize: 26, color: 'var(--text)', lineHeight: 1.1 }}>
          Your <span style={{ color: 'var(--teal)' }}>Routine</span>
        </h1>
        <div style={{ fontSize: 12, color: 'var(--text2)', marginTop: 3, fontWeight: 300 }}>
          Tap a step to edit it
        </div>
      </div>

      <div className="scroll-area">
        {sections.map(({ phase, title }) => {
          const list = byPhase(phase);
          if (list.length === 0 && phase === 'minoxidil') return null;
          return (
            <div key={phase}>
              <SectionHead title={title} onAdd={() => openAdd(phase)} />
              {list.map(s => (
                <RoutineItem
                  key={s.id}
                  step={s}
                  locked={!isStepUnlocked(s, state, today)}
                  daysLeft={daysUntilUnlock(s, state, today)}
                  onEdit={() => openEdit(s)}
                  onDelete={() => { onDelete(s.id); showToast('Step removed'); }}
                />
              ))}
            </div>
          );
        })}

        {/* Avoid */}
        <div style={{ padding: '22px 20px 10px' }}>
          <h2 style={{ fontFamily: 'var(--serif)', fontSize: 19, color: 'var(--text)' }}>Avoid</h2>
        </div>
        <div
          style={{
            margin: '0 20px 12px', background: 'rgba(224,85,85,0.05)',
            border: '1.5px solid rgba(224,85,85,0.3)', borderRadius: 16, padding: '14px 16px',
          }}
        >
          <h4
            style={{
              fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.5px',
              color: 'var(--red)', marginBottom: 10, fontWeight: 600,
            }}
          >
            Rosacea irritants — check every label
          </h4>
          {AVOID_ITEMS.map(item => (
            <div
              key={item}
              style={{
                fontSize: 12, color: 'var(--text2)', padding: '5px 0',
                borderBottom: '1px solid var(--border)',
                display: 'flex', alignItems: 'center', gap: 8,
              }}
            >
              <span
                style={{
                  width: 5, height: 5, borderRadius: '50%', background: 'var(--red)',
                  flexShrink: 0, opacity: 0.6,
                }}
              />
              {item}
            </div>
          ))}
        </div>

        <div style={{ height: 24 }} />
      </div>

      {/* Modal */}
      {modal.open && (
        <div
          onClick={closeModal}
          style={{
            position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)',
            backdropFilter: 'blur(4px)', WebkitBackdropFilter: 'blur(4px)',
            zIndex: 200, display: 'flex', alignItems: 'flex-end',
          }}
        >
          <div
            onClick={e => e.stopPropagation()}
            className="fade-up"
            style={{
              background: 'var(--bg2)', border: '1.5px solid var(--border)',
              borderRadius: '24px 24px 0 0',
              padding: '24px 20px calc(24px + var(--safe-bottom))',
              width: '100%', maxWidth: 430, margin: '0 auto',
            }}
          >
            <h3 style={{ fontFamily: 'var(--serif)', fontSize: 20, marginBottom: 16, color: 'var(--text)' }}>
              {modal.editId ? 'Edit step' : 'Add step'}
            </h3>

            {(['name', 'product', 'note'] as const).map(field => (
              <input
                key={field}
                value={modal[field]}
                onChange={e => set(field, e.target.value)}
                placeholder={
                  { name: 'Step name', product: 'Product', note: 'Note (optional)' }[field]
                }
                style={inputStyle}
              />
            ))}

            <select value={modal.phase} onChange={e => set('phase', e.target.value)} style={inputStyle}>
              {PHASES.map(p => <option key={p.value} value={p.value}>{p.label}</option>)}
            </select>
            <select value={modal.freq} onChange={e => set('freq', e.target.value)} style={inputStyle}>
              {FREQS.map(f => <option key={f.value} value={f.value}>{f.label}</option>)}
            </select>

            <div style={{ display: 'flex', gap: 10, marginTop: 6 }}>
              <button onClick={closeModal} style={cancelBtnStyle}>Cancel</button>
              <button onClick={handleSave} style={confirmBtnStyle}>
                {modal.editId ? 'Save' : 'Add step'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function SectionHead({ title, onAdd }: { title: string; onAdd: () => void }) {
  return (
    <div
      style={{
        padding: '22px 20px 10px', display: 'flex',
        alignItems: 'center', justifyContent: 'space-between',
      }}
    >
      <h2 style={{ fontFamily: 'var(--serif)', fontSize: 19, color: 'var(--text)' }}>{title}</h2>
      <button
        onClick={onAdd}
        aria-label={`Add a ${title.toLowerCase()} step`}
        style={{
          width: 30, height: 30, borderRadius: '50%',
          background: 'var(--teal-glow)', border: '1.5px solid var(--teal)',
          color: 'var(--teal)', fontSize: 19, display: 'flex',
          alignItems: 'center', justifyContent: 'center', cursor: 'pointer', lineHeight: 1,
        }}
      >
        +
      </button>
    </div>
  );
}

function RoutineItem({
  step, locked, daysLeft, onEdit, onDelete,
}: {
  step: RoutineStep;
  locked: boolean;
  daysLeft: number;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const isDaily = step.freq === 'daily';
  return (
    <div
      style={{
        margin: '0 20px 10px', background: 'var(--card)',
        border: '1.5px solid var(--border)', borderRadius: 16,
        padding: '14px 16px', display: 'flex', alignItems: 'flex-start', gap: 12,
        opacity: locked ? 0.5 : 1,
      }}
    >
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          {locked && (
            <span aria-label="Locked" style={{ color: 'var(--text3)', display: 'flex', flexShrink: 0 }}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} width={11} height={11}>
                <rect x="4" y="11" width="16" height="10" rx="2" />
                <path d="M8 11V7a4 4 0 0 1 8 0v4" />
              </svg>
            </span>
          )}
          <span style={{ fontSize: 14, fontWeight: 500, color: 'var(--text)' }}>{step.name}</span>
        </div>
        <div style={{ fontSize: 12, color: 'var(--text3)', marginTop: 3 }}>{step.product}</div>
        {step.note && (
          <div
            style={{
              fontSize: 11, color: 'var(--text2)', marginTop: 6,
              lineHeight: 1.5, fontStyle: 'italic',
            }}
          >
            {step.note}
          </div>
        )}
        <div style={{ display: 'flex', gap: 6, marginTop: 7, flexWrap: 'wrap' }}>
          <span
            style={{
              display: 'inline-block', fontSize: 10, fontWeight: 600,
              padding: '2px 8px', borderRadius: 6, letterSpacing: '0.3px',
              background: isDaily ? 'rgba(61,217,179,0.1)' : 'rgba(240,192,96,0.1)',
              color: isDaily ? 'var(--teal)' : 'var(--amber)',
            }}
          >
            {step.freqLabelOverride ?? freqLabel(step.freq)}
          </span>
          {locked && (
            <span
              style={{
                display: 'inline-block', fontSize: 10, fontWeight: 500,
                padding: '2px 8px', borderRadius: 6,
                background: 'var(--bg3)', color: 'var(--text3)',
              }}
            >
              {daysLeft > 0
                ? `Unlocks in ${daysLeft} ${daysLeft === 1 ? 'day' : 'days'}`
                : `Unlocks day ${step.unlockDay}`}
            </span>
          )}
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 6, flexShrink: 0 }}>
        <IconBtn onClick={onEdit} hover="amber" label="Edit step">
          <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
          <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
        </IconBtn>
        <IconBtn onClick={onDelete} hover="red" label="Delete step">
          <polyline points="3 6 5 6 21 6" />
          <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
          <path d="M10 11v6M14 11v6" />
        </IconBtn>
      </div>
    </div>
  );
}

function IconBtn({
  onClick, children, hover, label,
}: { onClick: () => void; children: React.ReactNode; hover: 'red' | 'amber'; label: string }) {
  const [hov, setHov] = useState(false);
  return (
    <button
      onClick={onClick}
      aria-label={label}
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{
        width: 28, height: 28, borderRadius: 8,
        border: `1px solid ${hov ? (hover === 'red' ? 'var(--red-dim)' : 'var(--amber-dim)') : 'var(--border)'}`,
        background: 'var(--bg2)',
        display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer',
        color: hov ? (hover === 'red' ? 'var(--red)' : 'var(--amber)') : 'var(--text3)',
        transition: 'all 0.15s',
      }}
    >
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} width={14} height={14}>
        {children}
      </svg>
    </button>
  );
}

const inputStyle: React.CSSProperties = {
  width: '100%', background: 'var(--bg3)', border: '1.5px solid var(--border)',
  borderRadius: 12, padding: '12px 14px', color: 'var(--text)',
  fontFamily: 'var(--sans)', fontSize: 14, outline: 'none',
  marginBottom: 10, WebkitAppearance: 'none', appearance: 'none',
};

const cancelBtnStyle: React.CSSProperties = {
  flex: 1, padding: 13, background: 'var(--bg3)', border: '1.5px solid var(--border)',
  borderRadius: 14, color: 'var(--text2)', fontFamily: 'var(--sans)',
  fontSize: 14, fontWeight: 500, cursor: 'pointer',
};

const confirmBtnStyle: React.CSSProperties = {
  flex: 2, padding: 13, background: 'var(--teal)', border: 'none',
  borderRadius: 14, color: 'var(--bg)', fontFamily: 'var(--sans)',
  fontSize: 14, fontWeight: 600, cursor: 'pointer',
};
