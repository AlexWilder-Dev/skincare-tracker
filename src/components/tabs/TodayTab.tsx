'use client';

import { useState, useMemo, useEffect } from 'react';
import { useDayCompletions } from '@/lib/hooks';
import {
  isStepActiveToday, freqLabel, getGreeting, getTodayLabel, todayKey, getDefaultPhase,
} from '@/lib/utils';
import { isStepUnlocked, daysUntilUnlock, pendingMilestone, checkInStatus, displayDay } from '@/lib/timeline';
import type { RoutineStep, Phase, AppState } from '@/lib/types';
import AbsorptionTimer from '../AbsorptionTimer';
import { MilestoneBanner, CheckInBanner, InstallPrompt } from '../Banners';

interface Props {
  steps: RoutineStep[];
  state: AppState;
  streak: number;
  weekPct: number;
  lastCheckInDate: string | null;
  onToggle: () => void;
  onUpdateState: (patch: Partial<AppState>) => void;
  onGoToCheckIn: () => void;
}

export default function TodayTab({
  steps, state, streak, weekPct, lastCheckInDate, onToggle, onUpdateState, onGoToCheckIn,
}: Props) {
  const [phase, setPhase] = useState<Phase>(getDefaultPhase());
  const [greeting, setGreeting] = useState(getGreeting());
  const [todayLabel, setTodayLabel] = useState('');
  const today = todayKey();
  const { toggle, isCompleted } = useDayCompletions(today);

  useEffect(() => {
    setTodayLabel(getTodayLabel());
    const id = setInterval(() => setGreeting(getGreeting()), 60_000);
    return () => clearInterval(id);
  }, []);

  const faceSteps = useMemo(
    () => steps.filter(s => s.phase === phase).sort((a, b) => a.order - b.order),
    [steps, phase]
  );
  const bodySteps = useMemo(() => steps.filter(s => s.phase === 'body'), [steps]);
  const minoxidilSteps = useMemo(
    () => steps.filter(s => s.phase === 'minoxidil')
      .filter(s => (phase === 'morning' ? s.id.endsWith('-am') : s.id.endsWith('-pm'))),
    [steps, phase]
  );

  // Only steps that are both due today and unlocked count towards progress.
  const countable = faceSteps.filter(
    s => isStepActiveToday(s.freq) && isStepUnlocked(s, state, today)
  );
  const completedCount = countable.filter(s => isCompleted(s.id, s.phase)).length;
  const pct = countable.length ? Math.round((completedCount / countable.length) * 100) : 0;
  const allDone = countable.length > 0 && completedCount === countable.length;

  const milestone = pendingMilestone(state, today);
  const checkIn = checkInStatus(state, lastCheckInDate, today);
  const dayNo = displayDay(state.routineStartDate, today);

  const handleToggle = async (step: RoutineStep) => {
    await toggle(step.id, step.phase);
    onToggle();
  };

  const dismissMilestone = () => {
    if (!milestone) return;
    if (milestone.kind === 'prompt') {
      onUpdateState({ gpPromptDismissed: true });
    } else {
      onUpdateState({ seenMilestones: [...state.seenMilestones, milestone.id] });
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      {/* Top bar */}
      <div
        style={{
          padding: 'calc(var(--safe-top) + 16px) 20px 16px',
          background: 'var(--bg)', borderBottom: '1px solid var(--border)', flexShrink: 0,
        }}
      >
        <h1 style={{ fontFamily: 'var(--serif)', fontSize: 26, color: 'var(--text)', lineHeight: 1.1 }}>
          Good <span style={{ color: 'var(--teal)' }}>{greeting}</span>
        </h1>
        <div
          style={{
            fontSize: 12, color: 'var(--text2)', marginTop: 3,
            fontWeight: 300, letterSpacing: '0.3px',
            display: 'flex', alignItems: 'center', gap: 8,
          }}
        >
          <span>{todayLabel}</span>
          {state.routineStartDate && (
            <>
              <span style={{ color: 'var(--text3)' }}>·</span>
              <span style={{ color: 'var(--teal-dim)' }}>Day {dayNo}</span>
            </>
          )}
        </div>
      </div>

      <div className="scroll-area">
        {/* Stats */}
        <div style={{ padding: '16px 20px 8px' }}>
          <div style={{ display: 'flex', gap: 8 }}>
            <StatCard num={streak} label="Day Streak" />
            <StatCard num={`${pct}%`} label="Today" />
            <StatCard num={`${weekPct}%`} label="This Week" />
          </div>
        </div>

        <InstallPrompt />

        {milestone && <MilestoneBanner milestone={milestone} onDismiss={dismissMilestone} />}

        {checkIn.due && (
          <CheckInBanner
            weekNumber={checkIn.weekNumber}
            onOpen={onGoToCheckIn}
            onDismiss={() => onUpdateState({ lastCheckInPromptDismissed: today })}
          />
        )}

        {/* Phase toggle */}
        <div style={{ display: 'flex', gap: 8, padding: '12px 20px 0' }}>
          <PhaseBtn
            active={phase === 'morning'} onClick={() => setPhase('morning')}
            icon={<SunIcon />} label="Morning"
          />
          <PhaseBtn
            active={phase === 'evening'} onClick={() => setPhase('evening')}
            icon={<MoonIcon />} label="Evening"
          />
        </div>

        {/* Progress */}
        <div style={{ padding: '16px 20px 4px' }}>
          <div
            style={{
              display: 'flex', justifyContent: 'space-between', fontSize: 11,
              color: 'var(--text3)', marginBottom: 6,
              textTransform: 'uppercase', letterSpacing: '0.5px',
            }}
          >
            <span>{phase === 'morning' ? 'Morning Progress' : 'Evening Progress'}</span>
            <span>{completedCount} / {countable.length}</span>
          </div>
          <div style={{ height: 4, background: 'var(--border)', borderRadius: 2, overflow: 'hidden' }}>
            <div
              style={{
                height: '100%',
                background: 'linear-gradient(90deg, var(--teal-dim), var(--teal))',
                borderRadius: 2, width: `${pct}%`, transition: 'width 0.4s ease',
              }}
            />
          </div>
        </div>

        {allDone && (
          <div
            className="fade-up"
            style={{
              margin: '10px 20px 0', padding: 15,
              background: 'var(--teal-glow)',
              border: '1.5px solid rgba(61,217,179,0.4)',
              borderRadius: 16, textAlign: 'center',
            }}
          >
            <div style={{ fontFamily: 'var(--serif)', fontSize: 20, color: 'var(--teal)' }}>All done</div>
            <div style={{ fontSize: 12, color: 'var(--text2)', marginTop: 4 }}>
              That is the {phase} routine complete.
            </div>
          </div>
        )}

        {/* Face routine */}
        <div style={{ padding: '12px 20px 0', display: 'flex', flexDirection: 'column', gap: 10 }}>
          {faceSteps.map(step => (
            <StepCard
              key={step.id}
              step={step}
              state={state}
              today={today}
              done={isCompleted(step.id, step.phase)}
              onToggle={() => handleToggle(step)}
            />
          ))}
        </div>

        {/* Body */}
        {bodySteps.length > 0 && (
          <>
            <SectionLabel>Body</SectionLabel>
            <div style={{ padding: '0 20px', display: 'flex', flexDirection: 'column', gap: 10 }}>
              {bodySteps.map(step => (
                <StepCard
                  key={step.id}
                  step={step}
                  state={state}
                  today={today}
                  done={isCompleted(step.id, step.phase)}
                  onToggle={() => handleToggle(step)}
                />
              ))}
            </div>
          </>
        )}

        {/* Minoxidil — independent tracker */}
        {minoxidilSteps.length > 0 && (
          <>
            <SectionLabel
              hint={
                state.minoxidilStartDate
                  ? `Day ${displayDay(state.minoxidilStartDate, today)} · own timeline`
                  : 'Set a start date in settings'
              }
            >
              Minoxidil
            </SectionLabel>
            <div style={{ padding: '0 20px', display: 'flex', flexDirection: 'column', gap: 10 }}>
              {minoxidilSteps.map(step => (
                <StepCard
                  key={step.id}
                  step={step}
                  state={state}
                  today={today}
                  done={isCompleted(step.id, step.phase)}
                  onToggle={() => handleToggle(step)}
                />
              ))}
            </div>
          </>
        )}

        <div style={{ height: 24 }} />
      </div>
    </div>
  );
}

// ── Step card ──────────────────────────────────────────────────────────────

function StepCard({
  step, state, today, done, onToggle,
}: {
  step: RoutineStep;
  state: AppState;
  today: string;
  done: boolean;
  onToggle: () => void;
}) {
  const unlocked = isStepUnlocked(step, state, today);
  const dueToday = isStepActiveToday(step.freq);
  const untilUnlock = daysUntilUnlock(step, state, today);
  const interactive = unlocked && dueToday;

  const badge = !unlocked
    ? untilUnlock > 0 ? `Unlocks in ${untilUnlock} ${untilUnlock === 1 ? 'day' : 'days'}` : 'Locked'
    : !dueToday
      ? 'Not today'
      : step.freqLabelOverride ?? freqLabel(step.freq);

  const badgeAccent = unlocked && dueToday && step.freq !== 'daily';

  return (
    <div
      style={{
        background: done ? 'rgba(61,217,179,0.05)' : 'var(--card)',
        border: `1.5px solid ${done ? 'rgba(61,217,179,0.3)' : 'var(--border)'}`,
        borderRadius: 16,
        opacity: unlocked ? (dueToday ? 1 : 0.5) : 0.42,
        position: 'relative',
        overflow: 'hidden',
        transition: 'all 0.2s',
      }}
    >
      {done && (
        <div style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: 3, background: 'var(--teal)' }} />
      )}

      <button
        onClick={() => interactive && onToggle()}
        disabled={!interactive}
        style={{
          width: '100%', background: 'none', border: 'none',
          padding: '14px 16px', display: 'flex', alignItems: 'center', gap: 14,
          cursor: interactive ? 'pointer' : 'default', textAlign: 'left',
        }}
      >
        {/* Checkbox / padlock */}
        {unlocked ? (
          <div
            style={{
              width: 28, height: 28, borderRadius: '50%',
              border: `2px solid ${done ? 'var(--teal)' : 'var(--border)'}`,
              background: done ? 'var(--teal)' : 'var(--bg2)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              flexShrink: 0, transition: 'all 0.2s',
            }}
          >
            {done && (
              <svg viewBox="0 0 24 24" fill="none" stroke="var(--bg)" strokeWidth={3} width={14} height={14} className="check-pop">
                <path d="M20 6L9 17l-5-5" />
              </svg>
            )}
          </div>
        ) : (
          <div
            aria-label="Locked"
            style={{
              width: 28, height: 28, borderRadius: '50%',
              border: '1.5px solid var(--border)', background: 'var(--bg2)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              flexShrink: 0, color: 'var(--text3)',
            }}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} width={13} height={13}>
              <rect x="4" y="11" width="16" height="10" rx="2" />
              <path d="M8 11V7a4 4 0 0 1 8 0v4" />
            </svg>
          </div>
        )}

        <div style={{ flex: 1, minWidth: 0 }}>
          <div
            style={{
              fontSize: 14, fontWeight: 500,
              color: done ? 'var(--text2)' : 'var(--text)',
              textDecoration: done ? 'line-through' : 'none',
            }}
          >
            {step.name}
          </div>
          <div
            style={{
              fontSize: 11, color: 'var(--text3)', marginTop: 2,
              overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
            }}
          >
            {step.product}
          </div>
        </div>

        <div
          style={{
            fontSize: 10, fontWeight: 500, padding: '3px 7px', borderRadius: 6,
            background: badgeAccent ? 'rgba(240,192,96,0.15)' : !unlocked ? 'var(--bg3)' : 'var(--bg3)',
            color: badgeAccent ? 'var(--amber)' : 'var(--text3)',
            flexShrink: 0, whiteSpace: 'nowrap',
          }}
        >
          {badge}
        </div>
      </button>

      {/* Extras below the tap target so they do not toggle the step */}
      {(step.absorptionTimer || step.dryingNotice) && unlocked && dueToday && (
        <div style={{ padding: '0 16px 13px', marginTop: -4 }}>
          {step.absorptionTimer && <AbsorptionTimer />}
          {step.dryingNotice && (
            <div
              style={{
                marginTop: 8, padding: '9px 11px', borderRadius: 10,
                background: 'rgba(240,192,96,0.07)',
                border: '1px solid rgba(240,192,96,0.25)',
                color: 'var(--amber)', fontSize: 11, lineHeight: 1.5,
                display: 'flex', gap: 7, alignItems: 'flex-start',
              }}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} width={13} height={13} style={{ flexShrink: 0, marginTop: 1 }}>
                <circle cx="12" cy="12" r="10" /><path d="M12 16v-4M12 8h.01" />
              </svg>
              {step.dryingNotice}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ── Bits ───────────────────────────────────────────────────────────────────

function SectionLabel({ children, hint }: { children: React.ReactNode; hint?: string }) {
  return (
    <div
      style={{
        padding: '22px 20px 10px', display: 'flex',
        alignItems: 'baseline', justifyContent: 'space-between', gap: 10,
      }}
    >
      <h2 style={{ fontFamily: 'var(--serif)', fontSize: 19, color: 'var(--text)' }}>{children}</h2>
      {hint && <span style={{ fontSize: 10.5, color: 'var(--text3)' }}>{hint}</span>}
    </div>
  );
}

function StatCard({ num, label }: { num: string | number; label: string }) {
  return (
    <div
      style={{
        flex: 1, background: 'var(--card)', border: '1px solid var(--border)',
        borderRadius: 14, padding: '12px 10px', textAlign: 'center',
      }}
    >
      <div style={{ fontFamily: 'var(--serif)', fontSize: 26, color: 'var(--teal)', lineHeight: 1 }}>{num}</div>
      <div
        style={{
          fontSize: 9.5, color: 'var(--text3)', marginTop: 4,
          textTransform: 'uppercase', letterSpacing: '0.5px',
        }}
      >
        {label}
      </div>
    </div>
  );
}

function PhaseBtn({
  active, onClick, icon, label,
}: { active: boolean; onClick: () => void; icon: React.ReactNode; label: string }) {
  return (
    <button
      onClick={onClick}
      style={{
        flex: 1, padding: 10, borderRadius: 12,
        border: `1.5px solid ${active ? 'var(--teal)' : 'var(--border)'}`,
        background: active ? 'var(--teal-glow)' : 'var(--card)',
        color: active ? 'var(--teal)' : 'var(--text2)',
        fontFamily: 'var(--sans)', fontSize: 13, fontWeight: 500,
        cursor: 'pointer', display: 'flex', alignItems: 'center',
        justifyContent: 'center', gap: 6, transition: 'all 0.2s',
      }}
    >
      {icon} {label}
    </button>
  );
}

function SunIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} width={16} height={16}>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
    </svg>
  );
}

function MoonIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} width={16} height={16}>
      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
    </svg>
  );
}
