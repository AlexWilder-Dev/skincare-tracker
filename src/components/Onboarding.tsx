'use client';

interface Props { onComplete: () => void; }

export default function Onboarding({ onComplete }: Props) {
  return (
    <div
      style={{
        position: 'fixed', inset: 0, background: 'var(--bg)', zIndex: 500,
        display: 'flex', flexDirection: 'column', alignItems: 'center',
        justifyContent: 'center', padding: '40px 32px', textAlign: 'center',
      }}
    >
      <div style={{ fontFamily: 'var(--serif)', fontSize: 52, color: 'var(--teal)', lineHeight: 1, marginBottom: 8 }}>
        skin.
      </div>
      <div style={{ fontSize: 14, color: 'var(--text2)', marginBottom: 40, fontWeight: 300, letterSpacing: '0.5px' }}>
        science-based. no fuss.
      </div>
      <p style={{ fontSize: 14, color: 'var(--text2)', lineHeight: 1.7, marginBottom: 32, maxWidth: 300 }}>
        Your personalised daily routine for rosacea, sebaceous filaments, and overall skin health.
        Built around evidence-based ingredients.
      </p>
      <button
        onClick={onComplete}
        style={{
          padding: '16px 48px',
          background: 'var(--teal)',
          color: 'var(--bg)',
          border: 'none',
          borderRadius: 50,
          fontFamily: 'var(--sans)',
          fontSize: 16,
          fontWeight: 600,
          cursor: 'pointer',
          letterSpacing: '0.5px',
        }}
      >
        Get Started
      </button>
      <div style={{ marginTop: 24, fontSize: 11, color: 'var(--text3)', lineHeight: 1.6 }}>
        Add to your home screen:<br />
        Safari → Share → Add to Home Screen
      </div>
    </div>
  );
}
