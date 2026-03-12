'use client';

import { useState, useMemo, useEffect } from 'react';
import { useCompletions } from '@/lib/hooks';
import { isStepActiveToday, freqLabel, getGreeting, getTodayLabel, todayKey, getDefaultPhase } from '@/lib/utils';
import type { RoutineStep, Phase } from '@/lib/types';

interface Props {
  steps: RoutineStep[];
  streak: number;
  weekCount: number;
  onToggle?: () => void; // callback to refresh stats
}

export default function TodayTab({ steps, streak, weekCount, onToggle }: Props) {
  const [phase, setPhase] = useState<Phase>(getDefaultPhase());
  const [greeting, setGreeting] = useState(getGreeting());
  const [todayLabel, setTodayLabel] = useState('');
  const today = todayKey();
  const { toggle, isCompleted } = useCompletions(today, phase);

  useEffect(() => {
    setTodayLabel(getTodayLabel());
    const id = setInterval(() => setGreeting(getGreeting()), 60_000);
    return () => clearInterval(id);
  }, []);

  const phaseSteps = useMemo(
    () => steps.filter(s => s.phase === phase).sort((a, b) => a.order - b.order),
    [steps, phase]
  );

  const activeSteps = useMemo(() => phaseSteps.filter(s => isStepActiveToday(s.freq)), [phaseSteps]);
  const completedCount = activeSteps.filter(s => isCompleted(s.id)).length;
  const pct = activeSteps.length ? Math.round((completedCount / activeSteps.length) * 100) : 0;
  const allDone = activeSteps.length > 0 && completedCount === activeSteps.length;

  const handleToggle = async (stepId: string) => {
    await toggle(stepId);
    onToggle?.();
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      {/* Top Bar */}
      <div style={{
        padding: 'calc(var(--safe-top) + 16px) 20px 16px',
        background: 'var(--bg)',
        borderBottom: '1px solid var(--border)',
        flexShrink: 0,
      }}>
        <h1 style={{ fontFamily: 'var(--serif)', fontSize: 26, color: 'var(--text)', lineHeight: 1.1 }}>
          Good <span style={{ color: 'var(--teal)' }}>{greeting}</span>
        </h1>
        <div style={{ fontSize: 12, color: 'var(--text2)', marginTop: 3, fontWeight: 300, letterSpacing: '0.3px' }}>
          {todayLabel}
        </div>
      </div>

      <div className="scroll-area">
        {/* Stat Cards */}
        <div style={{ padding: '16px 20px 8px' }}>
          <div style={{ display: 'flex', gap: 8 }}>
            <StatCard num={streak} label="Day Streak" />
            <StatCard num={`${pct}%`} label="Today" />
            <StatCard num={weekCount} label="This Week" />
          </div>
        </div>

        {/* Phase Toggle */}
        <div style={{ display: 'flex', gap: 8, padding: '0 20px' }}>
          <PhaseBtn
            active={phase === 'morning'} onClick={() => setPhase('morning')}
            icon={<SunIcon />} label="Morning"
          />
          <PhaseBtn
            active={phase === 'evening'} onClick={() => setPhase('evening')}
            icon={<MoonIcon />} label="Evening"
          />
        </div>

        {/* Progress Bar */}
        <div style={{ padding: '16px 20px 4px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: 'var(--text3)', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
            <span>{phase === 'morning' ? 'Morning Progress' : 'Evening Progress'}</span>
            <span>{completedCount} / {activeSteps.length}</span>
          </div>
          <div style={{ height: 4, background: 'var(--border)', borderRadius: 2, overflow: 'hidden' }}>
            <div style={{
              height: '100%',
              background: 'linear-gradient(90deg, var(--teal-dim), var(--teal))',
              borderRadius: 2,
              width: `${pct}%`,
              transition: 'width 0.4s ease',
            }} />
          </div>
        </div>

        {/* All Done Banner */}
        {allDone && (
          <div style={{
            margin: '8px 20px', padding: 16,
            background: 'var(--teal-glow)',
            border: '1.5px solid rgba(61,217,179,0.4)',
            borderRadius: 16, textAlign: 'center',
          }} className="fade-up">
            <div style={{ fontFamily: 'var(--serif)', fontSize: 20, color: 'var(--teal)' }}>All done ✓</div>
            <div style={{ fontSize: 12, color: 'var(--text2)', marginTop: 4 }}>Great consistency. Keep it up.</div>
          </div>
        )}

        {/* Steps */}
        <div style={{ padding: '12px 20px', display: 'flex', flexDirection: 'column', gap: 10 }}>
          {phaseSteps.map(step => {
            const active = isStepActiveToday(step.freq);
            const done = isCompleted(step.id);
            return (
              <button
                key={step.id}
                onClick={() => active && handleToggle(step.id)}
                style={{
                  background: 'var(--card)',
                  border: `1.5px solid ${done ? 'rgba(61,217,179,0.3)' : 'var(--border)'}`,
                  borderRadius: 16,
                  padding: '14px 16px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 14,
                  cursor: active ? 'pointer' : 'default',
                  opacity: active ? 1 : 0.45,
                  position: 'relative',
                  overflow: 'hidden',
                  textAlign: 'left',
                  width: '100%',
                  transition: 'all 0.2s',
                  backgroundColor: done ? 'rgba(61,217,179,0.05)' : 'var(--card)',
                }}
              >
                {/* Left accent */}
                {done && (
                  <div style={{
                    position: 'absolute', left: 0, top: 0, bottom: 0,
                    width: 3, background: 'var(--teal)',
                  }} />
                )}
                {/* Checkbox */}
                <div style={{
                  width: 28, height: 28, borderRadius: '50%',
                  border: `2px solid ${done ? 'var(--teal)' : 'var(--border)'}`,
                  background: done ? 'var(--teal)' : 'var(--bg2)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  flexShrink: 0, transition: 'all 0.2s',
                }}>
                  {done && (
                    <svg viewBox="0 0 24 24" fill="none" stroke={done ? 'var(--bg)' : 'white'} strokeWidth={3} width={14} height={14} className="check-pop">
                      <path d="M20 6L9 17l-5-5"/>
                    </svg>
                  )}
                </div>
                {/* Info */}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{
                    fontSize: 14, fontWeight: 500,
                    color: done ? 'var(--text2)' : 'var(--text)',
                    textDecoration: done ? 'line-through' : 'none',
                    transition: 'color 0.2s',
                  }}>{step.name}</div>
                  <div style={{ fontSize: 11, color: 'var(--text3)', marginTop: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {step.product}
                  </div>
                </div>
                {/* Freq badge */}
                <div style={{
                  fontSize: 10, fontWeight: 500,
                  padding: '3px 7px', borderRadius: 6,
                  background: active && step.freq !== 'daily'
                    ? 'rgba(240,192,96,0.15)'
                    : !active ? 'transparent' : 'var(--bg3)',
                  color: active && step.freq !== 'daily'
                    ? 'var(--amber)'
                    : !active ? 'var(--text3)' : 'var(--text3)',
                  opacity: !active ? 0.6 : 1,
                  flexShrink: 0,
                  whiteSpace: 'nowrap',
                }}>
                  {active ? freqLabel(step.freq) : 'Not today'}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function StatCard({ num, label }: { num: string | number; label: string }) {
  return (
    <div style={{
      flex: 1, background: 'var(--card)',
      border: '1px solid var(--border)',
      borderRadius: 14, padding: '12px 14px', textAlign: 'center',
    }}>
      <div style={{ fontFamily: 'var(--serif)', fontSize: 28, color: 'var(--teal)', lineHeight: 1 }}>{num}</div>
      <div style={{ fontSize: 10, color: 'var(--text3)', marginTop: 4, textTransform: 'uppercase', letterSpacing: '0.5px' }}>{label}</div>
    </div>
  );
}

function PhaseBtn({ active, onClick, icon, label }: { active: boolean; onClick: () => void; icon: React.ReactNode; label: string }) {
  return (
    <button onClick={onClick} style={{
      flex: 1, padding: 10, borderRadius: 12,
      border: `1.5px solid ${active ? 'var(--teal)' : 'var(--border)'}`,
      background: active ? 'var(--teal-glow)' : 'var(--card)',
      color: active ? 'var(--teal)' : 'var(--text2)',
      fontFamily: 'var(--sans)', fontSize: 13, fontWeight: 500,
      cursor: 'pointer', display: 'flex', alignItems: 'center',
      justifyContent: 'center', gap: 6, transition: 'all 0.2s',
    }}>
      {icon} {label}
    </button>
  );
}

function SunIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} width={16} height={16}>
      <circle cx="12" cy="12" r="4"/>
      <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/>
    </svg>
  );
}

function MoonIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} width={16} height={16}>
      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>
    </svg>
  );
}
