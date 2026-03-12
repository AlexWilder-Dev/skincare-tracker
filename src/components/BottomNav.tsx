'use client';

type Tab = 'today' | 'routine' | 'checkin';
interface Props { active: Tab; onChange: (t: Tab) => void; }

export default function BottomNav({ active, onChange }: Props) {
  return (
    <nav style={{
      position: 'fixed', bottom: 0, left: '50%', transform: 'translateX(-50%)',
      width: '100%', maxWidth: 430,
      background: 'rgba(17,30,27,0.92)',
      backdropFilter: 'blur(20px)', WebkitBackdropFilter: 'blur(20px)',
      borderTop: '1px solid var(--border)',
      display: 'flex',
      paddingBottom: 'var(--safe-bottom)',
      zIndex: 100,
    }}>
      <NavBtn id="today" active={active === 'today'} label="Today" onClick={() => onChange('today')}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} width={22} height={22}>
          <rect x="3" y="4" width="18" height="18" rx="2"/>
          <path d="M16 2v4M8 2v4M3 10h18"/>
        </svg>
      </NavBtn>
      <NavBtn id="routine" active={active === 'routine'} label="Routine" onClick={() => onChange('routine')}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} width={22} height={22}>
          <path d="M9 11l3 3L22 4"/>
          <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>
        </svg>
      </NavBtn>
      <NavBtn id="checkin" active={active === 'checkin'} label="Check-in" onClick={() => onChange('checkin')}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} width={22} height={22}>
          <path d="M22 12h-4l-3 9L9 3l-3 9H2"/>
        </svg>
      </NavBtn>
    </nav>
  );
}

function NavBtn({ active, label, onClick, children }: {
  id: string; active: boolean; label: string; onClick: () => void; children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      style={{
        flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center',
        gap: 4, padding: '10px 0 8px',
        background: 'none', border: 'none', cursor: 'pointer',
        color: active ? 'var(--teal)' : 'var(--text3)',
        fontFamily: 'var(--sans)', fontSize: 10, fontWeight: 500,
        letterSpacing: '0.5px', textTransform: 'uppercase',
        transition: 'color 0.2s',
      }}
    >
      {children}
      {label}
    </button>
  );
}
