'use client';

export type Tab = 'today' | 'routine' | 'products' | 'progress' | 'checkin';

interface Props {
  active: Tab;
  onChange: (t: Tab) => void;
}

const TABS: { id: Tab; label: string; icon: React.ReactNode }[] = [
  {
    id: 'today', label: 'Today',
    icon: (
      <>
        <rect x="3" y="4" width="18" height="18" rx="2" />
        <path d="M16 2v4M8 2v4M3 10h18" />
      </>
    ),
  },
  {
    id: 'routine', label: 'Routine',
    icon: (
      <>
        <path d="M9 11l3 3L22 4" />
        <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
      </>
    ),
  },
  {
    id: 'products', label: 'Products',
    icon: (
      <>
        <path d="M9 2h6v4l3 4v10a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V10l3-4z" />
        <path d="M6 13h12" />
      </>
    ),
  },
  {
    id: 'progress', label: 'Progress',
    icon: (
      <>
        <path d="M3 3v18h18" />
        <path d="M7 14l4-4 3 3 5-6" />
      </>
    ),
  },
  {
    id: 'checkin', label: 'Check-in',
    icon: (
      <>
        <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
        <circle cx="12" cy="13" r="4" />
      </>
    ),
  },
];

export default function BottomNav({ active, onChange }: Props) {
  return (
    <nav
      style={{
        position: 'fixed', bottom: 0, left: '50%', transform: 'translateX(-50%)',
        width: '100%', maxWidth: 430,
        background: 'rgba(17,30,27,0.93)',
        backdropFilter: 'blur(20px)', WebkitBackdropFilter: 'blur(20px)',
        borderTop: '1px solid var(--border)',
        display: 'flex',
        paddingBottom: 'var(--safe-bottom)',
        zIndex: 100,
      }}
    >
      {TABS.map(tab => {
        const isActive = active === tab.id;
        return (
          <button
            key={tab.id}
            onClick={() => onChange(tab.id)}
            aria-current={isActive ? 'page' : undefined}
            style={{
              flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center',
              gap: 4, padding: '10px 0 8px', minWidth: 0,
              background: 'none', border: 'none', cursor: 'pointer',
              color: isActive ? 'var(--teal)' : 'var(--text3)',
              fontFamily: 'var(--sans)', fontSize: 9, fontWeight: 500,
              letterSpacing: '0.3px', textTransform: 'uppercase',
              transition: 'color 0.2s',
            }}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} width={20} height={20}>
              {tab.icon}
            </svg>
            {tab.label}
          </button>
        );
      })}
    </nav>
  );
}
