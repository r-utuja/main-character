import { useState } from 'react'
import { where } from 'firebase/firestore'
import { differenceInCalendarDays, format, parseISO } from 'date-fns'
import { Legend } from '../components/day/Legend'
import { Donut } from '../components/timeline/Donut'
import { Timeline } from '../components/timeline/Timeline'
import { PatternCard } from '../components/track/PatternCard'
import { Segmented } from '../components/ui/Segmented'
import { StatSticker } from '../components/ui/StatSticker'
import { loadingCls, pageTitleCls } from '../components/ui/formClasses'
import { useCollection } from '../hooks/useCollection'
import { useEntries } from '../hooks/useEntries'
import { useLabels } from '../hooks/useLabels'
import { useNow } from '../hooks/useNow'
import { useUserDoc } from '../hooks/useUserDoc'
import { dayKey, hourLabel, lastKeys, shiftKey, shortDayLabel, weekRange } from '../lib/dates'
import { behindTarget, peakWindowStart } from '../lib/metrics'
import { leakHour, minutesByLabel, pieTotals, toHours } from '../lib/timeline'
import type { Session } from '../types'

type Scope = 'day' | 'week'

export default function Track() {
  const { settings } = useUserDoc()
  const now = useNow()
  const start = settings.dayStartHour
  const today = dayKey(now, start)
  const { all, byId } = useLabels('activity')

  const [scope, setScope] = useState<Scope>('day')
  const [endKey, setEndKey] = useState<string | null>(null)
  const end = endKey && endKey <= today ? endKey : today
  // today sits on top
  const rows = lastKeys(end, 7).reverse()
  const first = rows[rows.length - 1]

  // one day either side, so blocks that cross midnight see their neighbours
  const shown = useEntries(shiftKey(first, -1), shiftKey(end, 1))
  const recent = useEntries(shiftKey(today, -6), today)
  const peakFrom = shiftKey(today, -13)
  const { items: sessions } = useCollection<Session>('sessions', [where('date', '>=', peakFrom)], peakFrom)

  const known = new Set(all.map((l) => l.id))
  const keys = scope === 'day' ? [end] : rows
  const slices = pieTotals(minutesByLabel(shown.entries.filter((e) => keys.includes(e.date)), start, known))
  const total = slices.reduce((s, x) => s + x.minutes, 0)
  const leakIds = new Set(all.filter((l) => l.isLeak).map((l) => l.id))
  const leaked = slices.filter((s) => leakIds.has(s.labelId)).reduce((s, x) => s + x.minutes, 0)
  const top = slices.find((s) => s.labelId && !leakIds.has(s.labelId))
  const topLabel = top ? byId.get(top.labelId) : undefined
  const peak = peakWindowStart(sessions)

  const week = weekRange(today, settings.weekStartsOn)
  const weekMinutes = minutesByLabel(recent.entries.filter((e) => e.date >= week.start), start)
  const spent = Object.fromEntries(Object.entries(weekMinutes).map(([id, m]) => [id, m / 60]))
  const daysLeft = differenceInCalendarDays(parseISO(week.end), parseISO(today))
  const targets = all.filter((l) => !l.isLeak).map((l) => ({ labelId: l.id, hours: l.weeklyTargetHours ?? 0 }))

  const arrow = 'w-11 h-11 bg-transparent border-0 text-text text-xl disabled:opacity-30'
  const later = shiftKey(end, 7)

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-0.5">
          <button type="button" aria-label="Earlier week" onClick={() => setEndKey(shiftKey(end, -7))} className={`${arrow} -ml-3`}>
            ‹
          </button>
          <span className="font-mono text-xs tracking-[0.06em] text-muted">
            {format(parseISO(first), 'd MMM').toUpperCase()} – {format(parseISO(end), 'd MMM yyyy').toUpperCase()}
          </span>
          <button type="button" aria-label="Later week" disabled={end >= today} onClick={() => setEndKey(later > today ? today : later)} className={arrow}>
            ›
          </button>
        </div>
        <Segmented
          label="Totals for"
          value={scope}
          onChange={setScope}
          options={[
            { value: 'day', label: end === today ? 'today' : shortDayLabel(end).toLowerCase() },
            { value: 'week', label: end === today ? 'last 7 days' : 'these 7 days' },
          ]}
        />
      </div>

      <div className="flex flex-wrap items-end justify-between gap-6">
        <h1 className={pageTitleCls}>
          where did the hours
          <br />
          <span className="text-lime">actually</span> go?
        </h1>
        <div className="flex flex-wrap gap-3">
          <StatSticker value={`${toHours(total)}h`} label="tracked" bg="#CDF56A" rotate={-2} />
          <StatSticker value={top ? `${toHours(top.minutes)}h` : '–'} label={topLabel?.name ?? 'top label'} bg={topLabel?.color} rotate={1.5} />
          <StatSticker value={`${toHours(leaked)}h`} label="leaked" rotate={-1} leak />
          <StatSticker value={peak === null ? '–' : `${hourLabel(peak)}–${hourLabel((peak + 3) % 24)}`} label="peak focus hours" bg="#86CBFF" rotate={2} />
        </div>
      </div>

      {shown.loading ? (
        <p className={loadingCls}>LOADING…</p>
      ) : (
        <>
          <section className="bg-surface border-[1.5px] border-line rounded-card px-5 py-[18px]">
            <Donut slices={slices} labels={byId} />
          </section>
          <section className="bg-surface border-[1.5px] border-line rounded-card px-5 py-[18px] flex flex-col gap-3">
            <div className="flex flex-wrap justify-between items-center gap-2.5">
              <h2 className="m-0 font-display text-[20px] font-extrabold tracking-[-0.02em]">what actually happened</h2>
              <Legend />
            </div>
            <Timeline dates={rows} entries={shown.entries} today={today} now={now} dayStartHour={start} />
            <span className="text-xs text-muted">drag across empty space to add time · drag a block to move it, its edges to resize · click to edit</span>
          </section>
        </>
      )}

      {!recent.loading && <PatternCard today={today} leak={leakHour(recent.entries, leakIds, start)} behind={behindTarget(spent, targets, daysLeft)} labels={byId} />}
    </>
  )
}
