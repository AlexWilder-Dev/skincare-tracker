'use client';

import { useState } from 'react';
import { PRODUCTS } from '@/lib/products';
import type { AppState, Product, RoutineSlot } from '@/lib/types';
import { dayNumber } from '@/lib/timeline';
import { todayKey } from '@/lib/utils';

const SLOT_LABEL: Record<RoutineSlot, string> = {
  morning: 'Morning',
  evening: 'Evening',
  both: 'Morning & evening',
  body: 'Body',
};

export default function ProductsTab({ state }: { state: AppState }) {
  const [openId, setOpenId] = useState<string | null>(null);
  const today = todayKey();

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <div
        style={{
          padding: 'calc(var(--safe-top) + 16px) 20px 16px',
          background: 'var(--bg)', borderBottom: '1px solid var(--border)', flexShrink: 0,
        }}
      >
        <h1 style={{ fontFamily: 'var(--serif)', fontSize: 26, color: 'var(--text)', lineHeight: 1.1 }}>
          Product <span style={{ color: 'var(--teal)' }}>Library</span>
        </h1>
        <div style={{ fontSize: 12, color: 'var(--text2)', marginTop: 3, fontWeight: 300 }}>
          What each one does, and how to use it
        </div>
      </div>

      {/* Individual sides only — a `padding` shorthand would reset the
          padding-bottom that keeps the last card clear of the fixed nav. */}
      <div className="scroll-area" style={{ paddingTop: 16, paddingLeft: 20, paddingRight: 20 }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {PRODUCTS.map(product => (
            <ProductCard
              key={product.id}
              product={product}
              state={state}
              today={today}
              open={openId === product.id}
              onToggle={() => setOpenId(openId === product.id ? null : product.id)}
            />
          ))}
        </div>
        <div style={{ height: 24 }} />
      </div>
    </div>
  );
}

function ProductCard({
  product, state, today, open, onToggle,
}: {
  product: Product;
  state: AppState;
  today: string;
  open: boolean;
  onToggle: () => void;
}) {
  const start = product.timeline === 'minoxidil' ? state.minoxidilStartDate : state.routineStartDate;
  const day = dayNumber(start, today);
  const needsUnlock = Boolean(product.unlockDay && product.unlockDay > 1);
  const unlocked = !needsUnlock || (day !== null && day >= (product.unlockDay ?? 1));
  const daysLeft = needsUnlock && day !== null ? Math.max(0, (product.unlockDay ?? 1) - day) : null;

  return (
    <div
      style={{
        background: 'var(--card)',
        border: '1.5px solid var(--border)',
        borderRadius: 16,
        opacity: unlocked ? 1 : 0.55,
        overflow: 'hidden',
      }}
    >
      <button
        onClick={onToggle}
        aria-expanded={open}
        style={{
          width: '100%', background: 'none', border: 'none', cursor: 'pointer',
          padding: '15px 16px', textAlign: 'left',
          display: 'flex', alignItems: 'flex-start', gap: 12,
        }}
      >
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
            {!unlocked && (
              <span aria-label="Locked" style={{ color: 'var(--text3)', flexShrink: 0, display: 'flex' }}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} width={12} height={12}>
                  <rect x="4" y="11" width="16" height="10" rx="2" />
                  <path d="M8 11V7a4 4 0 0 1 8 0v4" />
                </svg>
              </span>
            )}
            <span style={{ fontSize: 14.5, fontWeight: 500, color: 'var(--text)' }}>{product.name}</span>
          </div>
          <div style={{ fontSize: 11.5, color: 'var(--text3)', marginTop: 3 }}>{product.brand}</div>
          <div style={{ display: 'flex', gap: 6, marginTop: 8, flexWrap: 'wrap' }}>
            <Tag>{SLOT_LABEL[product.slot]}</Tag>
            {product.timeline === 'minoxidil' && <Tag tone="amber">Own timeline</Tag>}
            {!unlocked && (
              <Tag tone="muted">
                {daysLeft !== null && daysLeft > 0
                  ? `Unlocks in ${daysLeft} ${daysLeft === 1 ? 'day' : 'days'}`
                  : `Unlocks day ${product.unlockDay}`}
              </Tag>
            )}
          </div>
        </div>
        <span
          aria-hidden
          style={{
            color: 'var(--text3)', flexShrink: 0, marginTop: 3,
            transform: open ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s',
            display: 'flex',
          }}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} width={16} height={16}>
            <path d="M6 9l6 6 6-6" />
          </svg>
        </span>
      </button>

      {open && (
        <div style={{ padding: '0 16px 16px' }} className="fade-up">
          <Divider />

          <Field label="What it is">{product.what}</Field>
          <Field label="What it treats">{product.treats}</Field>

          <div style={{ marginTop: 13 }}>
            <FieldLabel>How to apply</FieldLabel>
            <ol style={{ margin: '7px 0 0', paddingLeft: 0, listStyle: 'none' }}>
              {product.howTo.map((line, i) => (
                <li
                  key={i}
                  style={{
                    display: 'flex', gap: 9, alignItems: 'flex-start',
                    fontSize: 12.5, color: 'var(--text2)', lineHeight: 1.55,
                    padding: '4px 0',
                  }}
                >
                  <span
                    style={{
                      flexShrink: 0, width: 17, height: 17, borderRadius: '50%',
                      background: 'var(--bg3)', color: 'var(--teal)',
                      fontSize: 9.5, fontWeight: 600,
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      marginTop: 1,
                    }}
                  >
                    {i + 1}
                  </span>
                  <span>{line}</span>
                </li>
              ))}
            </ol>
          </div>

          <Field label="Where it sits">{SLOT_LABEL[product.slot]}</Field>

          {product.warnings && product.warnings.length > 0 && (
            <div
              style={{
                marginTop: 14, padding: '12px 13px', borderRadius: 12,
                background: 'rgba(224,85,85,0.05)',
                border: '1px solid rgba(224,85,85,0.28)',
              }}
            >
              <FieldLabel tone="red">Worth knowing</FieldLabel>
              {product.warnings.map((w, i) => (
                <div
                  key={i}
                  style={{
                    fontSize: 12, color: 'var(--text2)', lineHeight: 1.55,
                    marginTop: 6, display: 'flex', gap: 8, alignItems: 'flex-start',
                  }}
                >
                  <span
                    style={{
                      width: 5, height: 5, borderRadius: '50%', background: 'var(--red)',
                      flexShrink: 0, marginTop: 6, opacity: 0.7,
                    }}
                  />
                  <span>{w}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function Divider() {
  return <div style={{ height: 1, background: 'var(--border)', margin: '2px 0 13px' }} />;
}

function FieldLabel({ children, tone }: { children: React.ReactNode; tone?: 'red' }) {
  return (
    <div
      style={{
        fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.6px',
        color: tone === 'red' ? 'var(--red)' : 'var(--text3)', fontWeight: 600,
      }}
    >
      {children}
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div style={{ marginTop: 13 }}>
      <FieldLabel>{label}</FieldLabel>
      <div style={{ fontSize: 12.5, color: 'var(--text2)', lineHeight: 1.6, marginTop: 5 }}>
        {children}
      </div>
    </div>
  );
}

function Tag({ children, tone }: { children: React.ReactNode; tone?: 'amber' | 'muted' }) {
  const colors =
    tone === 'amber'
      ? { bg: 'rgba(240,192,96,0.12)', fg: 'var(--amber)' }
      : tone === 'muted'
        ? { bg: 'var(--bg3)', fg: 'var(--text3)' }
        : { bg: 'rgba(61,217,179,0.1)', fg: 'var(--teal)' };
  return (
    <span
      style={{
        fontSize: 10, fontWeight: 500, padding: '3px 8px', borderRadius: 6,
        background: colors.bg, color: colors.fg, letterSpacing: '0.2px',
      }}
    >
      {children}
    </span>
  );
}
