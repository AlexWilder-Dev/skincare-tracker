'use client';

import { useState } from 'react';
import { freqLabel, generateId } from '@/lib/utils';
import { AVOID_ITEMS } from '@/lib/defaults';
import type { RoutineStep, Phase, Freq } from '@/lib/types';
import { useToast } from '../Toast';

const FREQS: { value: Freq; label: string }[] = [
  { value: 'daily', label: 'Daily' },
  { value: '2x-week', label: '2x per week' },
  { value: '3x-week', label: '3x per week' },
  { value: 'weekly', label: 'Weekly' },
];

interface ModalState {
  open: boolean;
  editId: string | null;
  editPhase: Phase | null;
  name: string; product: string; note: string;
  phase: Phase; freq: Freq;
}

const EMPTY_MODAL: ModalState = {
  open: false, editId: null, editPhase: null,
  name: '', product: '', note: '', phase: 'morning', freq: 'daily',
};

interface Props {
  steps: RoutineStep[];
  onAdd: (s: RoutineStep) => void;
  onUpdate: (s: RoutineStep) => void;
  onDelete: (id: string) => void;
}

export default function RoutineTab({ steps, onAdd, onUpdate, onDelete }: Props) {
  const [modal, setModal] = useState<ModalState>(EMPTY_MODAL);
  const { showToast } = useToast();

  const morningSteps = steps.filter(s => s.phase === 'morning').sort((a, b) => a.order - b.order);
  const eveningSteps = steps.filter(s => s.phase === 'evening').sort((a, b) => a.order - b.order);

  const openAdd = (phase: Phase) => setModal({ ...EMPTY_MODAL, open: true, phase });
  const openEdit = (s: RoutineStep) => setModal({
    open: true, editId: s.id, editPhase: s.phase,
    name: s.name, product: s.product, note: s.note ?? '', phase: s.phase, freq: s.freq,
  });
  const closeModal = () => setModal(EMPTY_MODAL);

  const handleSave = () => {
    if (!modal.name.trim()) { showToast('Please enter a step name'); return; }

    if (modal.editId) {
      const existing = steps.find(s => s.id === modal.editId)!;
      onUpdate({ ...existing, name: modal.name, product: modal.product, note: modal.note, phase: modal.phase, freq: modal.freq });
      showToast('Step updated');
    } else {
      const phaseSteps = steps.filter(s => s.phase === modal.phase);
      const maxOrder = phaseSteps.reduce((m, s) => Math.max(m, s.order), -1);
      onAdd({ id: generateId(), name: modal.name, product: modal.product, note: modal.note, phase: modal.phase, freq: modal.freq, order: maxOrder + 1, createdAt: Date.now() });
      showToast('Step added');
    }
    closeModal();
  };

  const handleDelete = (id: string) => {
    onDelete(id);
    showToast('Step removed');
  };

  const set = (key: keyof ModalState, val: string) => setModal(m => ({ ...m, [key]: val }));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      {/* Top Bar */}
      <div style={{ padding: 'calc(var(--safe-top) + 16px) 20px 16px', background: 'var(--bg)', borderBottom: '1px solid var(--border)', flexShrink: 0 }}>
        <h1 style={{ fontFamily: 'var(--serif)', fontSize: 26, color: 'var(--text)', lineHeight: 1.1 }}>
          Your <span style={{ color: 'var(--teal)' }}>Routine</span>
        </h1>
        <div style={{ fontSize: 12, color: 'var(--text2)', marginTop: 3, fontWeight: 300 }}>Tap items to edit or remove</div>
      </div>

      <div className="scroll-area">
        {/* Morning */}
        <SectionHead title="☀︎ Morning Steps" onAdd={() => openAdd('morning')} />
        {morningSteps.map(s => (
          <RoutineItem key={s.id} step={s} onEdit={() => openEdit(s)} onDelete={() => handleDelete(s.id)} />
        ))}

        {/* Evening */}
        <SectionHead title="☾ Evening Steps" onAdd={() => openAdd('evening')} mt />
        {eveningSteps.map(s => (
          <RoutineItem key={s.id} step={s} onEdit={() => openEdit(s)} onDelete={() => handleDelete(s.id)} />
        ))}

        {/* Avoid */}
        <div style={{ padding: '20px 20px 8px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 }}>
          <h2 style={{ fontFamily: 'var(--serif)', fontSize: 20, color: 'var(--text)' }}>⊘ Avoid</h2>
        </div>
        <div style={{ margin: '0 20px 12px', background: 'rgba(224,85,85,0.05)', border: '1.5px solid rgba(224,85,85,0.3)', borderRadius: 16, padding: '14px 16px' }}>
          <h4 style={{ fontSize: 12, textTransform: 'uppercase', letterSpacing: '0.5px', color: 'var(--red)', marginBottom: 10, fontWeight: 600 }}>
            Rosacea irritants — check all labels
          </h4>
          {AVOID_ITEMS.map(item => (
            <div key={item} style={{ fontSize: 12, color: 'var(--text2)', padding: '4px 0', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--red)', flexShrink: 0, opacity: 0.6, display: 'inline-block' }} />
              {item}
            </div>
          ))}
        </div>

        <div style={{ height: 20 }} />
      </div>

      {/* Modal */}
      {modal.open && (
        <div
          style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(4px)', WebkitBackdropFilter: 'blur(4px)', zIndex: 200, display: 'flex', alignItems: 'flex-end', paddingBottom: 'var(--safe-bottom)' }}
          onClick={closeModal}
        >
          <div
            style={{ background: 'var(--bg2)', border: '1.5px solid var(--border)', borderRadius: '24px 24px 0 0', padding: '24px 20px', width: '100%', maxWidth: 430, margin: '0 auto' }}
            onClick={e => e.stopPropagation()}
            className="fade-up"
          >
            <h3 style={{ fontFamily: 'var(--serif)', fontSize: 20, marginBottom: 16, color: 'var(--text)' }}>
              {modal.editId ? 'Edit Step' : 'Add Step'}
            </h3>

            {(['name', 'product', 'note'] as const).map(field => (
              <input
                key={field}
                value={modal[field]}
                onChange={e => set(field, e.target.value)}
                placeholder={{ name: 'Step name (e.g. Cleanse)', product: 'Product (e.g. La Roche-Posay Toleriane)', note: 'Note (optional)' }[field]}
                style={inputStyle}
              />
            ))}

            <select value={modal.phase} onChange={e => set('phase', e.target.value)} style={inputStyle}>
              <option value="morning">Morning</option>
              <option value="evening">Evening</option>
            </select>
            <select value={modal.freq} onChange={e => set('freq', e.target.value)} style={inputStyle}>
              {FREQS.map(f => <option key={f.value} value={f.value}>{f.label}</option>)}
            </select>

            <div style={{ display: 'flex', gap: 10, marginTop: 6 }}>
              <button onClick={closeModal} style={cancelBtnStyle}>Cancel</button>
              <button onClick={handleSave} style={confirmBtnStyle}>
                {modal.editId ? 'Save' : 'Add Step'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function SectionHead({ title, onAdd, mt }: { title: string; onAdd: () => void; mt?: boolean }) {
  return (
    <div style={{ padding: `${mt ? 8 : 20}px 20px 8px`, display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: mt ? 8 : 0 }}>
      <h2 style={{ fontFamily: 'var(--serif)', fontSize: 20, color: 'var(--text)' }}>{title}</h2>
      <button onClick={onAdd} style={{ width: 32, height: 32, borderRadius: '50%', background: 'var(--teal-glow)', border: '1.5px solid var(--teal)', color: 'var(--teal)', fontSize: 20, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', lineHeight: 1 }}>+</button>
    </div>
  );
}

function RoutineItem({ step, onEdit, onDelete }: { step: RoutineStep; onEdit: () => void; onDelete: () => void }) {
  const isDaily = step.freq === 'daily';
  return (
    <div style={{ margin: '0 20px 10px', background: 'var(--card)', border: '1.5px solid var(--border)', borderRadius: 16, padding: '14px 16px', display: 'flex', alignItems: 'flex-start', gap: 12 }}>
      <div style={{ flex: 1 }}>
        <div style={{ fontSize: 14, fontWeight: 500, color: 'var(--text)' }}>{step.name}</div>
        <div style={{ fontSize: 12, color: 'var(--text3)', marginTop: 3 }}>{step.product}</div>
        {step.note && <div style={{ fontSize: 11, color: 'var(--text2)', marginTop: 6, lineHeight: 1.5, fontStyle: 'italic' }}>{step.note}</div>}
        <span style={{
          display: 'inline-block', fontSize: 10, fontWeight: 600,
          padding: '2px 8px', borderRadius: 6, marginTop: 5, letterSpacing: '0.3px',
          background: isDaily ? 'rgba(61,217,179,0.1)' : 'rgba(240,192,96,0.1)',
          color: isDaily ? 'var(--teal)' : 'var(--amber)',
        }}>
          {freqLabel(step.freq)}
        </span>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6, flexShrink: 0 }}>
        <IconBtn onClick={onEdit} hover="amber">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} width={14} height={14}><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
        </IconBtn>
        <IconBtn onClick={onDelete} hover="red">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} width={14} height={14}><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>
        </IconBtn>
      </div>
    </div>
  );
}

function IconBtn({ onClick, children, hover }: { onClick: () => void; children: React.ReactNode; hover: 'red' | 'amber' }) {
  const [hov, setHov] = useState(false);
  return (
    <button
      onClick={onClick}
      onMouseEnter={() => setHov(true)} onMouseLeave={() => setHov(false)}
      style={{
        width: 28, height: 28, borderRadius: 8,
        border: `1px solid ${hov ? (hover === 'red' ? 'var(--red-dim)' : 'var(--amber-dim)') : 'var(--border)'}`,
        background: 'var(--bg2)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        cursor: 'pointer',
        color: hov ? (hover === 'red' ? 'var(--red)' : 'var(--amber)') : 'var(--text3)',
        transition: 'all 0.15s',
      }}
    >{children}</button>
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
  borderRadius: 14, color: 'var(--text2)', fontFamily: 'var(--sans)', fontSize: 14,
  fontWeight: 500, cursor: 'pointer',
};

const confirmBtnStyle: React.CSSProperties = {
  flex: 2, padding: 13, background: 'var(--teal)', border: 'none',
  borderRadius: 14, color: 'var(--bg)', fontFamily: 'var(--sans)', fontSize: 14,
  fontWeight: 600, cursor: 'pointer',
};
