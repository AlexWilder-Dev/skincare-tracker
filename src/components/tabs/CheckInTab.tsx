'use client';

import { useState, useRef } from 'react';
import {
  ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid,
} from 'recharts';
import { generateId, compressImage, formatHistoryDate, formatChartDate } from '@/lib/utils';
import type { CheckIn } from '@/lib/types';
import { useToast } from '../Toast';

interface Props {
  checkIns: CheckIn[];
  onSave: (ci: CheckIn) => void;
  onDelete: (id: string) => void;
}

const SLIDERS = [
  { key: 'redness' as const,  label: 'Redness / Rosacea',  lowerBetter: true },
  { key: 'blemish' as const,  label: 'Blemishes',           lowerBetter: true },
  { key: 'overall' as const,  label: 'Overall skin feel',   lowerBetter: false },
  { key: 'eyes'    as const,  label: 'Under-eye circles',   lowerBetter: true },
];

const CHART_COLORS: Record<string, string> = {
  redness: '#e05555',
  blemish:  '#f0c060',
  overall:  '#3dd9b3',
  eyes:     '#60a5fa',
};

export default function CheckInTab({ checkIns, onSave, onDelete }: Props) {
  const [values, setValues] = useState({ redness: 5, blemish: 5, overall: 5, eyes: 5 });
  const [notes, setNotes] = useState('');
  const [pendingPhotos, setPendingPhotos] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const { showToast } = useToast();

  const addPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const compressed = await compressImage(file);
    setPendingPhotos(prev => [...prev, compressed]);
  };

  const handleSave = async () => {
    setSaving(true);
    await onSave({
      id: generateId(),
      date: new Date().toISOString(),
      ...values,
      notes,
      photos: [...pendingPhotos],
      createdAt: Date.now(),
    });
    setValues({ redness: 5, blemish: 5, overall: 5, eyes: 5 });
    setNotes('');
    setPendingPhotos([]);
    if (fileRef.current) fileRef.current.value = '';
    showToast('Check-in saved ✓');
    setSaving(false);
  };

  // Chart: last 12 entries, oldest first
  const chartData = [...checkIns]
    .sort((a, b) => a.createdAt - b.createdAt)
    .slice(-12)
    .map(ci => ({
      date: formatChartDate(ci.date),
      Redness: ci.redness,
      Blemishes: ci.blemish,
      'Overall Feel': ci.overall,
      'Under-eye': ci.eyes,
    }));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      {/* Top Bar */}
      <div style={{ padding: 'calc(var(--safe-top) + 16px) 20px 16px', background: 'var(--bg)', borderBottom: '1px solid var(--border)', flexShrink: 0 }}>
        <h1 style={{ fontFamily: 'var(--serif)', fontSize: 26, color: 'var(--text)', lineHeight: 1.1 }}>
          Weekly <span style={{ color: 'var(--teal)' }}>Check-in</span>
        </h1>
        <div style={{ fontSize: 12, color: 'var(--text2)', marginTop: 3, fontWeight: 300 }}>Track progress over time</div>
      </div>

      <div className="scroll-area">
        {/* Form Card */}
        <div style={{ margin: '16px 20px 10px', background: 'var(--card)', border: '1.5px solid var(--border)', borderRadius: 20, padding: 20 }}>
          <h3 style={{ fontFamily: 'var(--serif)', fontSize: 18, color: 'var(--text)', marginBottom: 16 }}>
            How&apos;s your skin this week?
          </h3>

          {SLIDERS.map(({ key, label }) => (
            <div key={key} style={{ marginBottom: 18 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: 'var(--text2)', marginBottom: 8, fontWeight: 500 }}>
                <span>{label}</span>
                <span style={{ fontWeight: 600, color: 'var(--teal)', fontSize: 14 }}>{values[key]}</span>
              </div>
              <input
                type="range" min={1} max={10}
                value={values[key]}
                onChange={e => setValues(v => ({ ...v, [key]: Number(e.target.value) }))}
              />
            </div>
          ))}

          <label style={{ fontSize: 12, color: 'var(--text2)', fontWeight: 500, marginBottom: 8, display: 'block' }}>
            Notes (reactions, changes, anything notable)
          </label>
          <textarea
            value={notes}
            onChange={e => setNotes(e.target.value)}
            rows={3}
            placeholder="e.g. Less redness this week, slight tingling from azelaic acid settling down..."
            style={{
              width: '100%', background: 'var(--bg2)', border: '1.5px solid var(--border)',
              borderRadius: 12, padding: 12, color: 'var(--text)', fontFamily: 'var(--sans)',
              fontSize: 13, resize: 'none', outline: 'none', lineHeight: 1.5,
            }}
          />

          {/* Photos */}
          <div style={{ marginTop: 14 }}>
            <label style={{ fontSize: 12, color: 'var(--text2)', fontWeight: 500, marginBottom: 8, display: 'block' }}>
              Progress photo (optional)
            </label>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              {pendingPhotos.map((src, i) => (
                <img key={i} src={src} alt="" style={{ width: 72, height: 72, borderRadius: 12, objectFit: 'cover', border: '1.5px solid var(--border)' }} />
              ))}
              <label style={{
                width: 72, height: 72, borderRadius: 12, border: '1.5px dashed var(--border)',
                background: 'var(--bg2)', display: 'flex', flexDirection: 'column',
                alignItems: 'center', justifyContent: 'center', cursor: 'pointer',
                color: 'var(--text3)', fontSize: 10, gap: 4,
              }}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} width={20} height={20}>
                  <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/>
                  <circle cx="12" cy="13" r="4"/>
                </svg>
                Add Photo
                <input ref={fileRef} type="file" accept="image/*" capture="user" style={{ display: 'none' }} onChange={addPhoto} />
              </label>
            </div>
          </div>

          <button
            onClick={handleSave}
            disabled={saving}
            style={{
              width: '100%', padding: 14, background: saving ? 'var(--bg3)' : 'var(--teal)',
              color: saving ? 'var(--text3)' : 'var(--bg)',
              border: 'none', borderRadius: 14, fontFamily: 'var(--sans)',
              fontSize: 15, fontWeight: 600, cursor: saving ? 'default' : 'pointer',
              marginTop: 16, letterSpacing: '0.3px',
            }}
          >
            {saving ? 'Saving…' : 'Save Check-in'}
          </button>
        </div>

        {/* Trend Chart */}
        {chartData.length >= 2 && (
          <div style={{ margin: '0 20px 10px', background: 'var(--card)', border: '1.5px solid var(--border)', borderRadius: 16, padding: '16px' }}>
            <h3 style={{ fontFamily: 'var(--serif)', fontSize: 16, color: 'var(--text)', marginBottom: 12 }}>Trends</h3>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px 14px', marginBottom: 12 }}>
              {Object.entries(CHART_COLORS).map(([k, color]) => (
                <div key={k} style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                  <span style={{ width: 10, height: 10, borderRadius: '50%', background: color, display: 'inline-block' }} />
                  <span style={{ fontSize: 10, color: 'var(--text3)', textTransform: 'capitalize' }}>{k}</span>
                </div>
              ))}
            </div>
            <ResponsiveContainer width="100%" height={160}>
              <LineChart data={chartData} margin={{ top: 5, right: 5, bottom: 0, left: -22 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="date" tick={{ fill: 'var(--text3)', fontSize: 9 }} axisLine={false} tickLine={false} />
                <YAxis domain={[1, 10]} tick={{ fill: 'var(--text3)', fontSize: 9 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ background: 'var(--card2)', border: '1px solid var(--border)', borderRadius: 8, fontSize: 11 }} labelStyle={{ color: 'var(--text2)' }} />
                <Line type="monotone" dataKey="Redness" stroke={CHART_COLORS.redness} strokeWidth={2} dot={{ r: 3 }} />
                <Line type="monotone" dataKey="Blemishes" stroke={CHART_COLORS.blemish} strokeWidth={2} dot={{ r: 3 }} />
                <Line type="monotone" dataKey="Overall Feel" stroke={CHART_COLORS.overall} strokeWidth={2} dot={{ r: 3 }} />
                <Line type="monotone" dataKey="Under-eye" stroke={CHART_COLORS.eyes} strokeWidth={2} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}

        {/* History */}
        <div style={{ padding: '20px 20px 8px', display: 'flex', alignItems: 'center' }}>
          <h2 style={{ fontFamily: 'var(--serif)', fontSize: 20, color: 'var(--text)' }}>History</h2>
        </div>

        {checkIns.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '24px 20px', color: 'var(--text3)', fontSize: 13 }}>
            No check-ins yet. Your weekly entries will appear here.
          </div>
        ) : (
          checkIns.slice(0, 12).map(ci => (
            <HistoryEntry key={ci.id} ci={ci} onDelete={() => onDelete(ci.id)} />
          ))
        )}

        <div style={{ height: 20 }} />
      </div>
    </div>
  );
}

function pill(label: string, val: number, lowerBetter: boolean) {
  const effective = lowerBetter ? 11 - val : val;
  const cls = effective >= 7 ? 'good' : effective >= 4 ? 'mid' : 'bad';
  const colors = {
    good: { bg: 'rgba(61,217,179,0.1)', color: 'var(--teal)' },
    mid:  { bg: 'rgba(240,192,96,0.1)',  color: 'var(--amber)' },
    bad:  { bg: 'rgba(224,85,85,0.1)',   color: 'var(--red)' },
  };
  return { label, val, style: { padding: '4px 10px', borderRadius: 8, fontSize: 11, fontWeight: 600, ...colors[cls] } };
}

function HistoryEntry({ ci, onDelete }: { ci: CheckIn; onDelete: () => void }) {
  const pills = [
    pill('Redness', ci.redness, true),
    pill('Blemishes', ci.blemish, true),
    pill('Overall', ci.overall, false),
    pill('Eyes', ci.eyes, true),
  ];

  return (
    <div style={{ margin: '0 20px 12px', background: 'var(--card)', border: '1.5px solid var(--border)', borderRadius: 16, padding: 16 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 }}>
        <div style={{ fontSize: 11, color: 'var(--text3)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
          {formatHistoryDate(ci.date)}
        </div>
        <button onClick={onDelete} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text3)', padding: 2 }}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} width={14} height={14}>
            <polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>
          </svg>
        </button>
      </div>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: ci.notes || ci.photos?.length ? 10 : 0 }}>
        {pills.map(p => (
          <div key={p.label} style={p.style as React.CSSProperties}>{p.label}: {p.val}/10</div>
        ))}
      </div>
      {ci.notes && <div style={{ fontSize: 12, color: 'var(--text2)', lineHeight: 1.5, fontStyle: 'italic' }}>"{ci.notes}"</div>}
      {ci.photos?.length > 0 && (
        <div style={{ display: 'flex', gap: 6, marginTop: 10, flexWrap: 'wrap' }}>
          {ci.photos.map((src, i) => (
            <img key={i} src={src} alt="" style={{ width: 60, height: 60, borderRadius: 10, objectFit: 'cover' }} />
          ))}
        </div>
      )}
    </div>
  );
}
