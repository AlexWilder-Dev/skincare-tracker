'use client';

import { useMemo, useState } from 'react';
import {
  ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid,
} from 'recharts';
import type { AppState, CheckIn, PhotoRecord } from '@/lib/types';
import type { Stats } from '@/lib/hooks';
import { MILESTONES, dayNumber, nextMilestone, displayDay } from '@/lib/timeline';
import { formatChartDate, todayKey, formatDayKey, addDays } from '@/lib/utils';
import PhotoTimeline from '../PhotoTimeline';

const METRICS = [
  { key: 'Redness',    color: '#e05555' },
  { key: 'Blemishes',  color: '#f0c060' },
  { key: 'Overall',    color: '#3dd9b3' },
  { key: 'Under-eye',  color: '#60a5fa' },
];

interface Props {
  state: AppState;
  stats: Stats;
  checkIns: CheckIn[];
  photos: PhotoRecord[];
  onGoToCheckIn: () => void;
}

export default function ProgressTab({ state, stats, checkIns, photos, onGoToCheckIn }: Props) {
  const [showAllPhotos, setShowAllPhotos] = useState(false);
  const today = todayKey();
  const day = dayNumber(state.routineStartDate, today);
  const upcoming = nextMilestone(state, today);

  const chartData = useMemo(
    () =>
      [...checkIns]
        .sort((a, b) => a.createdAt - b.createdAt)
        .slice(-12)
        .map(ci => ({
          date: formatChartDate(ci.date),
          Redness: ci.redness,
          Blemishes: ci.blemish,
          Overall: ci.overall,
          'Under-eye': ci.eyes,
        })),
    [checkIns]
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <div
        style={{
          padding: 'calc(var(--safe-top) + 16px) 20px 16px',
          background: 'var(--bg)', borderBottom: '1px solid var(--border)', flexShrink: 0,
        }}
      >
        <h1 style={{ fontFamily: 'var(--serif)', fontSize: 26, color: 'var(--text)', lineHeight: 1.1 }}>
          Your <span style={{ color: 'var(--teal)' }}>Progress</span>
        </h1>
        <div style={{ fontSize: 12, color: 'var(--text2)', marginTop: 3, fontWeight: 300 }}>
          {state.routineStartDate
            ? `Day ${displayDay(state.routineStartDate, today)} · started ${formatDayKey(state.routineStartDate)}`
            : 'Set a start date in settings'}
        </div>
      </div>

      {/* Individual sides only — a `padding` shorthand would reset the
          padding-bottom that keeps the last card clear of the fixed nav. */}
      <div className="scroll-area" style={{ paddingTop: 16, paddingLeft: 20, paddingRight: 20 }}>
        {/* Headline numbers */}
        <div style={{ display: 'flex', gap: 8 }}>
          <Stat num={stats.streak} label="Day Streak" />
          <Stat num={`${stats.weekPct}%`} label="This Week" />
          <Stat num={`${stats.allTimePct}%`} label="All Time" />
        </div>

        {/* Trends */}
        <Card title="Trends">
          {chartData.length < 2 ? (
            <Empty
              text="Two check-ins will draw a trend line here."
              actionLabel="Add a check-in"
              onAction={onGoToCheckIn}
            />
          ) : (
            <>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px 14px', marginBottom: 12 }}>
                {METRICS.map(m => (
                  <div key={m.key} style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                    <span style={{ width: 9, height: 9, borderRadius: '50%', background: m.color }} />
                    <span style={{ fontSize: 10, color: 'var(--text3)' }}>{m.key}</span>
                  </div>
                ))}
              </div>
              <ResponsiveContainer width="100%" height={170}>
                <LineChart data={chartData} margin={{ top: 5, right: 6, bottom: 0, left: -24 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis dataKey="date" tick={{ fill: 'var(--text3)', fontSize: 9 }} axisLine={false} tickLine={false} />
                  <YAxis domain={[1, 10]} tick={{ fill: 'var(--text3)', fontSize: 9 }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      background: 'var(--card2)', border: '1px solid var(--border)',
                      borderRadius: 8, fontSize: 11,
                    }}
                    labelStyle={{ color: 'var(--text2)' }}
                  />
                  {METRICS.map(m => (
                    <Line
                      key={m.key} type="monotone" dataKey={m.key}
                      stroke={m.color} strokeWidth={2} dot={{ r: 2.5 }}
                    />
                  ))}
                </LineChart>
              </ResponsiveContainer>
            </>
          )}
        </Card>

        {/* Photos */}
        <Card
          title="Photos"
          action={
            photos.length > 0
              ? { label: showAllPhotos ? 'Collapse' : 'See all', onClick: () => setShowAllPhotos(v => !v) }
              : undefined
          }
        >
          {photos.length === 0 ? (
            <Empty
              text="Progress photos will appear here once you add some."
              actionLabel="Add a check-in"
              onAction={onGoToCheckIn}
            />
          ) : showAllPhotos ? (
            <PhotoTimeline photos={photos} />
          ) : (
            <PhotoTimeline photos={photos} compact onOpenFull={() => setShowAllPhotos(true)} />
          )}
        </Card>

        {/* Milestones */}
        <Card title="Milestones">
          {day === null ? (
            <Empty text="Set a routine start date to see your timeline." />
          ) : (
            <div>
              <MilestoneRow
                label="Core routine"
                sub="Cleanser, niacinamide, azelaic acid, moisturiser, SPF, caffeine"
                state="done"
                meta="Day 1"
              />
              {MILESTONES.map(m => {
                const reached = day >= m.day;
                const inDays = m.day - day;
                return (
                  <MilestoneRow
                    key={m.id}
                    label={m.title}
                    sub={m.body}
                    state={reached ? 'done' : 'pending'}
                    meta={
                      reached
                        ? `Day ${m.day}`
                        : `In ${inDays} ${inDays === 1 ? 'day' : 'days'}`
                    }
                  />
                );
              })}
              {upcoming && state.routineStartDate && (
                <div
                  style={{
                    marginTop: 12, paddingTop: 12, borderTop: '1px solid var(--border)',
                    fontSize: 11.5, color: 'var(--text3)', lineHeight: 1.55,
                  }}
                >
                  Next up: <span style={{ color: 'var(--text2)' }}>{upcoming.milestone.title}</span> on{' '}
                  {formatDayKey(addDays(state.routineStartDate, upcoming.milestone.day - 1))}.
                </div>
              )}
            </div>
          )}
        </Card>

        <div style={{ height: 24 }} />
      </div>
    </div>
  );
}

// ── Bits ───────────────────────────────────────────────────────────────────

function Stat({ num, label }: { num: string | number; label: string }) {
  return (
    <div
      style={{
        flex: 1, background: 'var(--card)', border: '1px solid var(--border)',
        borderRadius: 14, padding: '14px 10px', textAlign: 'center',
      }}
    >
      <div style={{ fontFamily: 'var(--serif)', fontSize: 26, color: 'var(--teal)', lineHeight: 1 }}>{num}</div>
      <div
        style={{
          fontSize: 9.5, color: 'var(--text3)', marginTop: 5,
          textTransform: 'uppercase', letterSpacing: '0.5px',
        }}
      >
        {label}
      </div>
    </div>
  );
}

function Card({
  title, children, action,
}: {
  title: string;
  children: React.ReactNode;
  action?: { label: string; onClick: () => void };
}) {
  return (
    <div
      style={{
        marginTop: 12, background: 'var(--card)', border: '1.5px solid var(--border)',
        borderRadius: 16, padding: 16,
      }}
    >
      <div
        style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          marginBottom: 12, gap: 10,
        }}
      >
        <h2 style={{ fontFamily: 'var(--serif)', fontSize: 17, color: 'var(--text)' }}>{title}</h2>
        {action && (
          <button
            onClick={action.onClick}
            style={{
              background: 'none', border: 'none', cursor: 'pointer',
              color: 'var(--teal)', fontFamily: 'var(--sans)', fontSize: 11.5, padding: 0,
            }}
          >
            {action.label}
          </button>
        )}
      </div>
      {children}
    </div>
  );
}

function Empty({
  text, actionLabel, onAction,
}: { text: string; actionLabel?: string; onAction?: () => void }) {
  return (
    <div style={{ fontSize: 12.5, color: 'var(--text3)', lineHeight: 1.6 }}>
      {text}
      {actionLabel && onAction && (
        <button
          onClick={onAction}
          style={{
            display: 'block', marginTop: 10, padding: '8px 14px', borderRadius: 10,
            border: '1px solid var(--border)', background: 'var(--bg2)',
            color: 'var(--text2)', fontFamily: 'var(--sans)', fontSize: 12, cursor: 'pointer',
          }}
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}

function MilestoneRow({
  label, sub, state, meta,
}: { label: string; sub: string; state: 'done' | 'pending'; meta: string }) {
  const done = state === 'done';
  return (
    <div style={{ display: 'flex', gap: 11, padding: '9px 0', alignItems: 'flex-start' }}>
      <span
        style={{
          width: 18, height: 18, borderRadius: '50%', flexShrink: 0, marginTop: 1,
          border: `1.5px solid ${done ? 'var(--teal)' : 'var(--border)'}`,
          background: done ? 'var(--teal)' : 'transparent',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}
      >
        {done ? (
          <svg viewBox="0 0 24 24" fill="none" stroke="var(--bg)" strokeWidth={3.5} width={10} height={10}>
            <path d="M20 6L9 17l-5-5" />
          </svg>
        ) : (
          <svg viewBox="0 0 24 24" fill="none" stroke="var(--text3)" strokeWidth={2} width={9} height={9}>
            <rect x="4" y="11" width="16" height="10" rx="2" />
            <path d="M8 11V7a4 4 0 0 1 8 0v4" />
          </svg>
        )}
      </span>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 13, color: done ? 'var(--text)' : 'var(--text2)', fontWeight: 500 }}>
          {label}
        </div>
        <div style={{ fontSize: 11, color: 'var(--text3)', marginTop: 3, lineHeight: 1.5 }}>{sub}</div>
      </div>
      <span style={{ fontSize: 10, color: 'var(--text3)', flexShrink: 0, whiteSpace: 'nowrap', marginTop: 2 }}>
        {meta}
      </span>
    </div>
  );
}
