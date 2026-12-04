import { useState } from 'react'
import { documentId, where } from 'firebase/firestore'
import { differenceInCalendarDays, format, parseISO } from 'date-fns'
import { Legend } from '../components/day/Legend'
import { SlotEditor } from '../components/day/SlotEditor'
import { PatternCard } from '../components/track/PatternCard'
import { Segmented } from '../components/ui/Segmented'
import { StatSticker } from '../components/ui/StatSticker'
import { loadingCls, pageTitleCls } from '../components/ui/formClasses'
import { useAuth } from '../hooks/useAuth'
import { useCollection } from '../hooks/useCollection'
import { writeSlots } from '../hooks/useDay'
import { useLabels } from '../hooks/useLabels'
import { useNow } from '../hooks/useNow'
import { useUserDoc } from '../hooks/useUserDoc'
import { dayKey, hourLabel, hourOrder, lastKeys, shiftKey, shortDayLabel, weekRange } from '../lib/dates'
import { behindTarget, hoursByLabel, hoursOf, peakWindowStart, repeatedLeak, totalHours } from '../lib/metrics'
import { slotLook, slotName } from '../lib/slots'
import type { DayDoc, DayRow, Session } from '../types'

type Range = 'day' | 'week'

export default function Track() {
  const { user } = useAuth()
  const { settings } = useUserDoc()
  const now = useNow()
  const start = settings.dayStartHour
  const today = dayKey(now, start)
  const nowHour = now.getHours()
  const { all, byId } = useLabels('activity')

  const [range, setRange] = useState<Range>('day')
  const [endKey, setEndKey] = useState<string | null>(null)
  const [editing, setEditing] = useState<{ date: string; hour: number } | null>(null)

  const end = endKey && endKey <= today ? endKey : today
  const viewKeys = range === 'day' ? [end] : lastKeys(end, 7)
  const fetchFrom = [shiftKey(today, -13), shiftKey(end, -6)].sort()[0]
  const { items, loading } = useCollection<Partial<DayDoc>>('days', [where(documentId(), '>=', fetchFrom), where(documentId(), '<=', today)], fetchFrom + today)
  const { items: sessions } = useCollection<Session>('sessions', [where('date', '>=', fetchFrom)], fetchFrom)

  const byDate = new Map<string, DayRow>(items.map((d) => [d.id, d]))
  const dayOf = (key: string): DayRow => byDate.get(key) ?? { id: key }

  const byLabel = hoursByLabel(viewKeys.map(dayOf))
  const leakIds = new Set(all.filter((l) => l.isLeak).map((l) => l.id))
  const top = all
    .filter((l) => !l.isLeak && (byLabel[l.id] ?? 0) > 0)
    .sort((a, b) => byLabel[b.id] - byLabel[a.id])
    .slice(0, 2)
  const recent = lastKeys(today, 14)
  const peak = peakWindowStart(sessions.filter((s) => recent.includes(s.date)))

  const week = weekRange(today, settings.weekStartsOn)
  const weekSpent = hoursByLabel(lastKeys(today, 7).filter((k) => k >= week.start).map(dayOf))
  const daysLeft = differenceInCalendarDays(parseISO(week.end), parseISO(today))
  const targets = all.filter((l) => !l.archived && !l.isLeak).map((l) => ({ labelId: l.id, hours: l.weeklyTargetHours ?? 0 }))

  const order = hourOrder(start)
  const step = range === 'day' ? 1 : 7
  const rangeLabel =
    range === 'day'
      ? `${shortDayLabel(end)} ${format(parseISO(end), 'MMM yyyy').toUpperCase()}`
      : `7 DAYS · ${format(parseISO(viewKeys[0]), 'd MMM').toUpperCase()} – ${format(parseISO(end), 'd MMM').toUpperCase()}`
  const outline = { outline: '2px solid rgb(var(--accent))', outlineOffset: 1 }
  const arrow = 'w-11 h-11 bg-transparent border-0 text-text text-xl disabled:opacity-30'

  const cell = (key: string, h: number, className: string, text: boolean) => {
    const slot = dayOf(key).actual?.[String(h)]
    const look = slotLook(slot, byId)
    const name = slotName(slot, byId)
    const filled = look.style.background !== undefined
    return (
      <button
        key={h}
        type="button"
        aria-label={`${key} ${hourLabel(h)}:00 ${name}`}
        title={slot?.label || name}
        onClick={() => setEditing({ date: key, hour: h })}
        className={`${className} box-border ${look.className}`}
        style={{ ...look.style, ...(key === today && h === nowHour ? outline : null) }}
      >
        {text && slot ? <span className={`rounded px-1.5 py-0.5 ${filled ? 'text-ink' : 'text-text'}`}>{slot.label ? `${name} · ${slot.label}` : name}</span> : null}
      </button>
    )
  }

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-0.5">
          <button type="button" aria-label="Earlier" onClick={() => setEndKey(shiftKey(end, -step))} className={`${arrow} -ml-3`}>
            ‹
          </button>
          <span className="font-mono text-xs tracking-[0.06em] text-muted">{rangeLabel}</span>
          <button type="button" aria-label="Later" disabled={end >= today} onClick={() => setEndKey(shiftKey(end, step) > today ? today : shiftKey(end, step))} className={arrow}>
            ›
          </button>
        </div>
        <Segmented
          label="Range"
          value={range}
          onChange={setRange}
          options={[
            { value: 'day', label: 'day' },
            { value: 'week', label: 'week' },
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
          <StatSticker value={`${totalHours(byLabel)}h`} label="tracked" bg="#CDF56A" rotate={-2} />
          {top.map((l, i) => (
            <StatSticker key={l.id} value={`${byLabel[l.id]}h`} label={l.name} bg={l.color} rotate={i ? -1 : 1.5} />
          ))}
          <StatSticker value={`${hoursOf(byLabel, leakIds)}h`} label="leaked" rotate={-1} leak />
          <StatSticker value={peak === null ? '–' : `${hourLabel(peak)}–${hourLabel((peak + 3) % 24)}`} label="peak focus hours" bg="#86CBFF" rotate={2} />
        </div>
      </div>

      {loading ? (
        <p className={loadingCls}>LOADING…</p>
      ) : (
        <section className="bg-surface border-[1.5px] border-line rounded-card px-5 py-[18px] flex flex-col gap-3">
          <div className="flex flex-wrap justify-between items-center gap-2.5">
            <h2 className="m-0 font-display text-[20px] font-extrabold tracking-[-0.02em]">{range === 'day' ? 'hour by hour' : 'every hour, 7 days'}</h2>
            <Legend />
          </div>
          {range === 'day' ? (
            <div className="grid grid-cols-[52px_minmax(0,1fr)] gap-x-2.5 gap-y-1 items-center">
              {order.map((h) => (
                <div key={h} className="contents">
                  <span className={`font-mono text-[11.5px] font-semibold ${end === today && h === nowHour ? 'text-lime' : 'text-muted'}`}>{hourLabel(h)}:00</span>
                  {cell(end, h, 'h-9 rounded-lg px-1.5 text-left text-xs font-bold truncate', true)}
                </div>
              ))}
            </div>
          ) : (
            <div className="overflow-x-auto py-0.5">
              <div className="min-w-[760px] flex flex-col gap-1">
                {viewKeys.map((key) => (
                  <div key={key} className="grid grid-cols-[76px_minmax(0,1fr)] gap-2.5 items-center">
                    <span className={`font-mono text-[11.5px] font-semibold ${key === today ? 'text-lime' : 'text-muted'}`}>{shortDayLabel(key)}</span>
                    <div className="flex gap-[3px]">{order.map((h) => cell(key, h, 'flex-1 h-[26px] rounded p-0', false))}</div>
                  </div>
                ))}
                <div className="grid grid-cols-[76px_minmax(0,1fr)] gap-2.5 mt-0.5">
                  <span />
                  <div className="flex gap-[3px]">
                    {order.map((h) => (
                      <span key={h} className="flex-1 text-center font-mono text-[10px] text-muted">
                        {hourLabel(h)}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </section>
      )}

      {!loading && <PatternCard today={today} leak={repeatedLeak(lastKeys(today, 7).map(dayOf), leakIds)} behind={behindTarget(weekSpent, targets, daysLeft)} labels={byId} />}

      {editing && (
        <SlotEditor
          hour={editing.hour}
          current={dayOf(editing.date).actual?.[String(editing.hour)]}
          dayStartHour={start}
          onSave={(entries) => user && void writeSlots(user.uid, editing.date, entries)}
          onClose={() => setEditing(null)}
        />
      )}
    </>
  )
}
