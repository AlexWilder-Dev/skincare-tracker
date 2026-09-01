'use client';

import { useState, useRef, useCallback } from 'react';
import { generateId, formatHistoryDate } from '@/lib/utils';
import { compressImage, photoObjectUrl } from '@/lib/photos';
import { savePhoto, deletePhoto, updatePhotoCheckIn } from '@/lib/db';
import type { CheckIn, PhotoRecord, PhotoSlot } from '@/lib/types';
import PhotoTimeline from '../PhotoTimeline';
import { useToast } from '../Toast';

interface Props {
  checkIns: CheckIn[];
  photos: PhotoRecord[];
  onSave: (ci: CheckIn) => Promise<void> | void;
  onDelete: (id: string) => void;
  onPhotosChanged: () => void;
}

const SLIDERS = [
  { key: 'redness' as const, label: 'Redness / rosacea', lowerBetter: true },
  { key: 'blemish' as const, label: 'Blemishes',         lowerBetter: true },
  { key: 'overall' as const, label: 'Overall skin feel', lowerBetter: false },
  { key: 'eyes'    as const, label: 'Under-eye circles', lowerBetter: true },
];

const SLOTS: { key: PhotoSlot; label: string }[] = [
  { key: 'face', label: 'Face' },
  { key: 'arms', label: 'Arms' },
];

export default function CheckInTab({ checkIns, photos, onSave, onDelete, onPhotosChanged }: Props) {
  const [values, setValues] = useState({ redness: 5, blemish: 5, overall: 5, eyes: 5 });
  const [notes, setNotes] = useState('');
  const [pending, setPending] = useState<Record<PhotoSlot, PhotoRecord | null>>({ face: null, arms: null });
  const [saving, setSaving] = useState(false);
  const [busySlot, setBusySlot] = useState<PhotoSlot | null>(null);
  const [showTimeline, setShowTimeline] = useState(false);
  const inputRefs = { face: useRef<HTMLInputElement>(null), arms: useRef<HTMLInputElement>(null) };
  const { showToast } = useToast();

  const addPhoto = useCallback(
    async (slot: PhotoSlot, e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      setBusySlot(slot);
      try {
        const { blob, width, height } = await compressImage(file);
        // Replacing a pending photo should not leave the old one orphaned.
        const previous = pending[slot];
        if (previous) await deletePhoto(previous.id);
        const record = await savePhoto(blob, slot, { width, height });
        setPending(p => ({ ...p, [slot]: record }));
        onPhotosChanged();
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Could not add that photo');
      } finally {
        setBusySlot(null);
        if (inputRefs[slot].current) inputRefs[slot].current!.value = '';
      }
    },
    [pending, onPhotosChanged, showToast] // eslint-disable-line react-hooks/exhaustive-deps
  );

  const removePending = useCallback(
    async (slot: PhotoSlot) => {
      const record = pending[slot];
      if (!record) return;
      await deletePhoto(record.id);
      setPending(p => ({ ...p, [slot]: null }));
      onPhotosChanged();
    },
    [pending, onPhotosChanged]
  );

  const handleSave = async () => {
    setSaving(true);
    const id = generateId();
    const photoIds = (['face', 'arms'] as PhotoSlot[])
      .map(s => pending[s]?.id)
      .filter((v): v is string => Boolean(v));

    await onSave({
      id,
      date: new Date().toISOString(),
      ...values,
      notes,
      photoIds,
      createdAt: Date.now(),
    });

    // Back-link the already-stored photos to the check-in now that it has an id.
    await Promise.all(photoIds.map(pid => updatePhotoCheckIn(pid, id)));

    setValues({ redness: 5, blemish: 5, overall: 5, eyes: 5 });
    setNotes('');
    setPending({ face: null, arms: null });
    onPhotosChanged();
    showToast('Check-in saved');
    setSaving(false);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <div
        style={{
          padding: 'calc(var(--safe-top) + 16px) 20px 16px',
          background: 'var(--bg)', borderBottom: '1px solid var(--border)', flexShrink: 0,
        }}
      >
        <h1 style={{ fontFamily: 'var(--serif)', fontSize: 26, color: 'var(--text)', lineHeight: 1.1 }}>
          Weekly <span style={{ color: 'var(--teal)' }}>Check-in</span>
        </h1>
        <div style={{ fontSize: 12, color: 'var(--text2)', marginTop: 3, fontWeight: 300 }}>
          Ratings and progress photos
        </div>
      </div>

      <div className="scroll-area">
        {/* Form */}
        <div
          style={{
            margin: '16px 20px 10px', background: 'var(--card)',
            border: '1.5px solid var(--border)', borderRadius: 20, padding: 20,
          }}
        >
          <h3 style={{ fontFamily: 'var(--serif)', fontSize: 18, color: 'var(--text)', marginBottom: 16 }}>
            How is your skin this week?
          </h3>

          {SLIDERS.map(({ key, label }) => (
            <div key={key} style={{ marginBottom: 18 }}>
              <div
                style={{
                  display: 'flex', justifyContent: 'space-between', fontSize: 12,
                  color: 'var(--text2)', marginBottom: 8, fontWeight: 500,
                }}
              >
                <span>{label}</span>
                <span style={{ fontWeight: 600, color: 'var(--teal)', fontSize: 14 }}>{values[key]}</span>
              </div>
              <input
                type="range" min={1} max={10} value={values[key]}
                onChange={e => setValues(v => ({ ...v, [key]: Number(e.target.value) }))}
              />
            </div>
          ))}

          <label style={{ fontSize: 12, color: 'var(--text2)', fontWeight: 500, marginBottom: 8, display: 'block' }}>
            Notes
          </label>
          <textarea
            value={notes}
            onChange={e => setNotes(e.target.value)}
            rows={3}
            placeholder="Reactions, changes, anything notable…"
            style={{
              width: '100%', background: 'var(--bg2)', border: '1.5px solid var(--border)',
              borderRadius: 12, padding: 12, color: 'var(--text)', fontFamily: 'var(--sans)',
              fontSize: 13, resize: 'none', outline: 'none', lineHeight: 1.5,
            }}
          />

          {/* Photo slots */}
          <div style={{ marginTop: 16 }}>
            <label style={{ fontSize: 12, color: 'var(--text2)', fontWeight: 500, marginBottom: 9, display: 'block' }}>
              Progress photos
            </label>
            <div style={{ display: 'flex', gap: 10 }}>
              {SLOTS.map(({ key, label }) => {
                const record = pending[key];
                const busy = busySlot === key;
                return (
                  <div key={key} style={{ flex: 1 }}>
                    <div
                      style={{
                        fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.5px',
                        color: 'var(--text3)', marginBottom: 6,
                      }}
                    >
                      {label}
                    </div>
                    {record ? (
                      <div style={{ position: 'relative' }}>
                        <img
                          src={photoObjectUrl(record)}
                          alt={`${label} progress`}
                          style={{
                            width: '100%', aspectRatio: '1 / 1', objectFit: 'cover',
                            borderRadius: 12, border: '1.5px solid var(--border)', display: 'block',
                          }}
                        />
                        <button
                          onClick={() => removePending(key)}
                          aria-label={`Remove ${label} photo`}
                          style={{
                            position: 'absolute', top: 6, right: 6,
                            width: 24, height: 24, borderRadius: '50%',
                            background: 'rgba(6,12,11,0.82)', border: '1px solid var(--border)',
                            color: 'var(--text2)', display: 'flex', alignItems: 'center',
                            justifyContent: 'center', cursor: 'pointer',
                          }}
                        >
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} width={12} height={12}>
                            <path d="M18 6L6 18M6 6l12 12" />
                          </svg>
                        </button>
                      </div>
                    ) : (
                      <label
                        style={{
                          width: '100%', aspectRatio: '1 / 1', borderRadius: 12,
                          border: '1.5px dashed var(--border)', background: 'var(--bg2)',
                          display: 'flex', flexDirection: 'column', alignItems: 'center',
                          justifyContent: 'center', cursor: 'pointer',
                          color: 'var(--text3)', fontSize: 10, gap: 6,
                        }}
                      >
                        {busy ? (
                          <span style={{ fontSize: 10 }}>Compressing…</span>
                        ) : (
                          <>
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} width={19} height={19}>
                              <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
                              <circle cx="12" cy="13" r="4" />
                            </svg>
                            Add
                          </>
                        )}
                        <input
                          ref={inputRefs[key]}
                          type="file"
                          accept="image/*"
                          capture={key === 'face' ? 'user' : undefined}
                          style={{ display: 'none' }}
                          onChange={e => addPhoto(key, e)}
                        />
                      </label>
                    )}
                  </div>
                );
              })}
            </div>
            <div style={{ fontSize: 10.5, color: 'var(--text3)', marginTop: 8, lineHeight: 1.5 }}>
              Resized to 800px and stored on this device only.
            </div>
          </div>

          <button
            onClick={handleSave}
            disabled={saving}
            style={{
              width: '100%', padding: 14,
              background: saving ? 'var(--bg3)' : 'var(--teal)',
              color: saving ? 'var(--text3)' : 'var(--bg)',
              border: 'none', borderRadius: 14, fontFamily: 'var(--sans)',
              fontSize: 15, fontWeight: 600, cursor: saving ? 'default' : 'pointer',
              marginTop: 18, letterSpacing: '0.3px',
            }}
          >
            {saving ? 'Saving…' : 'Save check-in'}
          </button>
        </div>

        {/* Photo timeline */}
        <div
          style={{
            margin: '0 20px 10px', background: 'var(--card)',
            border: '1.5px solid var(--border)', borderRadius: 16, padding: 16,
          }}
        >
          <div
            style={{
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              marginBottom: showTimeline ? 14 : 0,
            }}
          >
            <h2 style={{ fontFamily: 'var(--serif)', fontSize: 17, color: 'var(--text)' }}>
              Photo timeline
            </h2>
            <button
              onClick={() => setShowTimeline(v => !v)}
              style={{
                background: 'none', border: 'none', cursor: 'pointer',
                color: 'var(--teal)', fontFamily: 'var(--sans)', fontSize: 11.5, padding: 0,
              }}
            >
              {showTimeline ? 'Hide' : `Show (${photos.length})`}
            </button>
          </div>
          {showTimeline && <PhotoTimeline photos={photos} />}
        </div>

        {/* History */}
        <div style={{ padding: '10px 20px 8px' }}>
          <h2 style={{ fontFamily: 'var(--serif)', fontSize: 20, color: 'var(--text)' }}>History</h2>
        </div>

        {checkIns.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '20px', color: 'var(--text3)', fontSize: 13 }}>
            No check-ins yet.
          </div>
        ) : (
          checkIns.slice(0, 12).map(ci => (
            <HistoryEntry key={ci.id} ci={ci} photos={photos} onDelete={() => onDelete(ci.id)} />
          ))
        )}

        <div style={{ height: 24 }} />
      </div>
    </div>
  );
}

function pill(label: string, val: number, lowerBetter: boolean) {
  const effective = lowerBetter ? 11 - val : val;
  const tone = effective >= 7 ? 'good' : effective >= 4 ? 'mid' : 'bad';
  const colors = {
    good: { bg: 'rgba(61,217,179,0.1)', color: 'var(--teal)' },
    mid:  { bg: 'rgba(240,192,96,0.1)', color: 'var(--amber)' },
    bad:  { bg: 'rgba(224,85,85,0.1)',  color: 'var(--red)' },
  } as const;
  return {
    label, val,
    style: { padding: '4px 10px', borderRadius: 8, fontSize: 11, fontWeight: 600, ...colors[tone] },
  };
}

function HistoryEntry({
  ci, photos, onDelete,
}: { ci: CheckIn; photos: PhotoRecord[]; onDelete: () => void }) {
  const pills = [
    pill('Redness', ci.redness, true),
    pill('Blemishes', ci.blemish, true),
    pill('Overall', ci.overall, false),
    pill('Eyes', ci.eyes, true),
  ];
  const mine = photos.filter(p => ci.photoIds?.includes(p.id));

  return (
    <div
      style={{
        margin: '0 20px 12px', background: 'var(--card)',
        border: '1.5px solid var(--border)', borderRadius: 16, padding: 16,
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 }}>
        <div style={{ fontSize: 11, color: 'var(--text3)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
          {formatHistoryDate(ci.date)}
        </div>
        <button
          onClick={onDelete}
          aria-label="Delete check-in"
          style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text3)', padding: 2 }}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} width={14} height={14}>
            <polyline points="3 6 5 6 21 6" />
            <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
          </svg>
        </button>
      </div>

      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        {pills.map(p => (
          <div key={p.label} style={p.style as React.CSSProperties}>
            {p.label}: {p.val}/10
          </div>
        ))}
      </div>

      {ci.notes && (
        <div style={{ fontSize: 12, color: 'var(--text2)', lineHeight: 1.5, fontStyle: 'italic', marginTop: 10 }}>
          &ldquo;{ci.notes}&rdquo;
        </div>
      )}

      {mine.length > 0 && (
        <div style={{ display: 'flex', gap: 6, marginTop: 10, flexWrap: 'wrap' }}>
          {mine.map(p => (
            <div key={p.id} style={{ position: 'relative' }}>
              <img
                src={photoObjectUrl(p)}
                alt={p.slot}
                style={{ width: 58, height: 58, borderRadius: 10, objectFit: 'cover', display: 'block' }}
              />
              <span
                style={{
                  position: 'absolute', bottom: 3, left: 3,
                  fontSize: 8, padding: '1px 5px', borderRadius: 4,
                  background: 'rgba(6,12,11,0.8)', color: 'var(--text2)',
                  textTransform: 'uppercase', letterSpacing: '0.4px',
                }}
              >
                {p.slot}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
