'use client';

import { useState, useMemo, useEffect } from 'react';
import type { PhotoRecord, PhotoSlot } from '@/lib/types';
import { photoObjectUrl } from '@/lib/photos';
import { formatDayKey } from '@/lib/utils';

interface Props {
  photos: PhotoRecord[];
  /** Render a condensed strip instead of the full grid. */
  compact?: boolean;
  onOpenFull?: () => void;
}

const SLOTS: { key: PhotoSlot; label: string }[] = [
  { key: 'face', label: 'Face' },
  { key: 'arms', label: 'Arms' },
];

export default function PhotoTimeline({ photos, compact, onOpenFull }: Props) {
  const [slot, setSlot] = useState<PhotoSlot>('face');
  const [expanded, setExpanded] = useState<PhotoRecord | null>(null);

  const bySlot = useMemo(
    () => photos.filter(p => p.slot === slot).sort((a, b) => a.takenAt - b.takenAt),
    [photos, slot]
  );

  const counts = useMemo(
    () => ({
      face: photos.filter(p => p.slot === 'face').length,
      arms: photos.filter(p => p.slot === 'arms').length,
    }),
    [photos]
  );

  // Close the lightbox on back/escape rather than trapping the user in it.
  useEffect(() => {
    if (!expanded) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setExpanded(null); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [expanded]);

  if (photos.length === 0) {
    return (
      <div style={{ padding: '18px 4px', color: 'var(--text3)', fontSize: 12.5, lineHeight: 1.6 }}>
        No photos yet. Add one at your next check-in and they will line up here, oldest to newest.
      </div>
    );
  }

  if (compact) {
    const recent = [...photos].sort((a, b) => b.takenAt - a.takenAt).slice(0, 6).reverse();
    return (
      <button
        onClick={onOpenFull}
        style={{
          display: 'flex', gap: 6, overflowX: 'auto', width: '100%',
          background: 'none', border: 'none', padding: 0, cursor: 'pointer',
        }}
        className="hide-scrollbar"
      >
        {recent.map(p => (
          <img
            key={p.id}
            src={photoObjectUrl(p)}
            alt=""
            style={{
              width: 56, height: 56, borderRadius: 10, objectFit: 'cover',
              border: '1px solid var(--border)', flexShrink: 0,
            }}
          />
        ))}
      </button>
    );
  }

  return (
    <div>
      {/* Slot tabs */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
        {SLOTS.map(s => {
          const active = slot === s.key;
          return (
            <button
              key={s.key}
              onClick={() => setSlot(s.key)}
              style={{
                flex: 1, padding: '9px 10px', borderRadius: 12,
                border: `1.5px solid ${active ? 'var(--teal)' : 'var(--border)'}`,
                background: active ? 'var(--teal-glow)' : 'var(--card)',
                color: active ? 'var(--teal)' : 'var(--text2)',
                fontFamily: 'var(--sans)', fontSize: 13, fontWeight: 500,
                cursor: 'pointer', transition: 'all 0.2s',
              }}
            >
              {s.label}
              <span style={{ opacity: 0.65, marginLeft: 6, fontSize: 11 }}>{counts[s.key]}</span>
            </button>
          );
        })}
      </div>

      {bySlot.length === 0 ? (
        <div style={{ padding: '18px 4px', color: 'var(--text3)', fontSize: 12.5 }}>
          No {slot} photos yet.
        </div>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            gap: 8,
          }}
        >
          {bySlot.map((p, i) => (
            <button
              key={p.id}
              onClick={() => setExpanded(p)}
              style={{
                position: 'relative', padding: 0, border: '1px solid var(--border)',
                borderRadius: 12, overflow: 'hidden', background: 'var(--bg2)',
                aspectRatio: '1 / 1', cursor: 'pointer',
              }}
            >
              <img
                src={photoObjectUrl(p)}
                alt={`${slot} photo ${i + 1}`}
                style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
              />
              <span
                style={{
                  position: 'absolute', left: 0, right: 0, bottom: 0,
                  padding: '10px 6px 4px',
                  background: 'linear-gradient(to top, rgba(6,12,11,0.85), transparent)',
                  color: 'var(--text2)', fontSize: 9.5, letterSpacing: '0.3px',
                }}
              >
                {formatDayKey(p.date)}
              </span>
            </button>
          ))}
        </div>
      )}

      {/* Full screen */}
      {expanded && (
        <div
          onClick={() => setExpanded(null)}
          style={{
            position: 'fixed', inset: 0, zIndex: 400,
            background: 'rgba(4,10,9,0.96)',
            display: 'flex', flexDirection: 'column',
            alignItems: 'center', justifyContent: 'center',
            padding: 'calc(var(--safe-top) + 16px) 16px calc(var(--safe-bottom) + 16px)',
          }}
        >
          <img
            src={photoObjectUrl(expanded)}
            alt=""
            style={{
              maxWidth: '100%', maxHeight: '78vh', objectFit: 'contain',
              borderRadius: 14, border: '1px solid var(--border)',
            }}
          />
          <div style={{ marginTop: 14, textAlign: 'center' }}>
            <div style={{ fontFamily: 'var(--serif)', fontSize: 18, color: 'var(--text)' }}>
              {formatDayKey(expanded.date)}
            </div>
            <div style={{ fontSize: 11.5, color: 'var(--text3)', marginTop: 3, textTransform: 'capitalize' }}>
              {expanded.slot}
              {expanded.width > 0 && ` · ${expanded.width}×${expanded.height}`}
            </div>
          </div>
          <button
            onClick={() => setExpanded(null)}
            aria-label="Close"
            style={{
              position: 'absolute', top: 'calc(var(--safe-top) + 12px)', right: 16,
              width: 36, height: 36, borderRadius: '50%',
              background: 'rgba(255,255,255,0.08)', border: '1px solid var(--border)',
              color: 'var(--text)', display: 'flex', alignItems: 'center',
              justifyContent: 'center', cursor: 'pointer',
            }}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} width={17} height={17}>
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
          </button>
        </div>
      )}
    </div>
  );
}
