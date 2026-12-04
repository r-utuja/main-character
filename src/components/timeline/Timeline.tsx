import { useRef, useState, type PointerEvent } from 'react'
import { useAuth } from '../../hooks/useAuth'
import { useLabels } from '../../hooks/useLabels'
import { formatTime, hourLabel, minutesSinceDayStart, shortDayLabel } from '../../lib/dates'
import { deleteEntry, saveBlock } from '../../lib/entries'
import { DAY_MIN, STEP, dragRange, entryRange, placeBlock, snapDown, type DragMode, type Range } from '../../lib/timeline'
import { toast } from '../../lib/toast'
import type { Entry } from '../../types'
import { BlockEditor, type Draft } from './BlockEditor'

interface Props {
  /** one row per date, in display order */
  dates: string[]
  /** must include the days either side of `dates`, so blocks can cross midnight without overlapping */
  entries: Entry[]
  today: string
  now: Date
  dayStartHour: number
}

interface Drag {
  mode: DragMode
  date: string
  id?: string
  origin: Range
  from: number
  to: number
  x: number
  moved: boolean
}

const pct = (min: number) => `${(min / DAY_MIN) * 100}%`
const TICKS = [0, 3, 6, 9, 12, 15, 18, 21, 24]

/** Horizontal day rows with free-form blocks. Drag to draw, move or resize; click to edit. */
export function Timeline({ dates, entries, today, now, dayStartHour }: Props) {
  const { user } = useAuth()
  const { byId } = useLabels('activity')
  const [drag, setDrag] = useState<Drag | null>(null)
  const [editing, setEditing] = useState<{ draft: Draft; id?: string } | null>(null)
  const rect = useRef<DOMRect | null>(null)
  const nowMin = minutesSinceDayStart(formatTime(now), dayStartHour)
  const many = dates.length > 1
  const columns = many ? 'grid-cols-[76px_minmax(0,1fr)_32px]' : 'grid-cols-[minmax(0,1fr)_32px]'

  const minuteAt = (x: number) => (rect.current ? ((x - rect.current.left) / rect.current.width) * DAY_MIN : 0)
  const describe = (e: Entry) => [`${e.start}–${e.end}`, (e.labelId && byId.get(e.labelId)?.name) || 'no label', e.note].filter(Boolean).join(' · ')
  const openEntry = (e: Entry) => setEditing({ id: e.id, draft: { date: e.date, range: entryRange(e, dayStartHour), labelId: e.labelId ?? '', note: e.note ?? '' } })

  const openNew = (date: string, range: Range) => {
    const fitted = placeBlock(date, range, entries, dayStartHour)
    if (!fitted) return toast('no room there')
    const trimmed = fitted.length === 1 ? { start: fitted[0].start, end: fitted[0].end } : range
    setEditing({ draft: { date, range: trimmed, labelId: '', note: '' } })
  }

  const down = (ev: PointerEvent<HTMLDivElement>, date: string) => {
    if (ev.button !== 0) return
    rect.current = ev.currentTarget.getBoundingClientRect()
    const target = ev.target as HTMLElement
    const id = target.closest<HTMLElement>('[data-block]')?.dataset.block
    const entry = entries.find((e) => e.id === id)
    const edge = target.dataset.edge as DragMode | undefined
    const at = minuteAt(ev.clientX)
    ev.currentTarget.setPointerCapture(ev.pointerId)
    const origin = entry ? entryRange(entry, dayStartHour) : { start: at, end: at }
    setDrag({ mode: entry ? (edge ?? 'move') : 'draw', date, id: entry?.id, origin, from: at, to: at, x: ev.clientX, moved: false })
  }

  const move = (ev: PointerEvent) => {
    if (drag) setDrag({ ...drag, to: minuteAt(ev.clientX), moved: drag.moved || Math.abs(ev.clientX - drag.x) > 4 })
  }

  const up = () => {
    if (!drag) return
    setDrag(null)
    const entry = entries.find((e) => e.id === drag.id)
    const range = dragRange(drag.mode, drag.origin, drag.from, drag.to)
    if (!entry) {
      if (drag.moved && range.end > range.start) return openNew(drag.date, range)
      const start = Math.max(0, Math.min(DAY_MIN - STEP, snapDown(drag.from)))
      return openNew(drag.date, { start, end: Math.min(DAY_MIN, start + 30) })
    }
    if (!drag.moved) return openEntry(entry)
    if (range.start === drag.origin.start && range.end === drag.origin.end) return
    const pieces = placeBlock(entry.date, range, entries, dayStartHour, entry.id)
    if (!pieces) return toast('no room there')
    if (user) saveBlock(user.uid, pieces, entry, dayStartHour, entry.id)
  }

  const save = (draft: Draft) => {
    const original = entries.find((e) => e.id === editing?.id)
    const pieces = placeBlock(draft.date, draft.range, entries, dayStartHour, original?.id)
    if (!pieces) return toast('no room there')
    const data = { labelId: draft.labelId || null, note: draft.note, source: original?.source ?? ('manual' as const), sessionId: original?.sessionId }
    if (user) saveBlock(user.uid, pieces, data, dayStartHour, original?.id)
    setEditing(null)
  }

  return (
    <div className="overflow-x-auto py-0.5">
      <div className="min-w-[560px] flex flex-col gap-1.5">
        {dates.map((date) => {
          const preview = drag && drag.date === date && drag.moved ? dragRange(drag.mode, drag.origin, drag.from, drag.to) : null
          return (
            <div key={date} className={`grid gap-2.5 items-center ${columns}`}>
              {many && <span className={`font-mono text-[11.5px] font-semibold ${date === today ? 'text-lime' : 'text-muted'}`}>{shortDayLabel(date)}</span>}
              <div
                onPointerDown={(e) => down(e, date)}
                onPointerMove={move}
                onPointerUp={up}
                onPointerCancel={() => setDrag(null)}
                className="relative h-11 rounded-lg bg-ink border border-line cursor-crosshair touch-none select-none overflow-hidden"
                style={{ backgroundImage: 'linear-gradient(to right, rgba(255,255,255,0.07) 1px, transparent 1px)', backgroundSize: `${100 / 24}% 100%` }}
              >
                {entries
                  .filter((e) => e.date === date && !(preview && drag?.id === e.id))
                  .map((e) => {
                    const r = entryRange(e, dayStartHour)
                    const label = e.labelId ? byId.get(e.labelId) : undefined
                    return (
                      <button
                        key={e.id}
                        type="button"
                        data-block={e.id}
                        title={describe(e)}
                        aria-label={describe(e)}
                        onClick={(ev) => ev.detail === 0 && openEntry(e)}
                        className={`absolute top-0.5 bottom-0.5 rounded-md p-0 overflow-hidden cursor-grab ${label?.isLeak ? 'mc-leak border-[1.5px] border-startup' : 'border-0'}`}
                        style={{ left: pct(r.start), width: pct(r.end - r.start), ...(label?.isLeak ? null : { background: label?.color ?? '#4A4356' }) }}
                      >
                        <span className={`block truncate px-2 text-left text-[11px] font-bold pointer-events-none ${label && !label.isLeak ? 'text-ink' : 'text-text'}`}>{label?.name ?? 'no label'}</span>
                        <span data-edge="start" className="absolute inset-y-0 left-0 w-1.5 cursor-ew-resize" />
                        <span data-edge="end" className="absolute inset-y-0 right-0 w-1.5 cursor-ew-resize" />
                      </button>
                    )
                  })}
                {preview && (
                  <span
                    className="absolute top-0.5 bottom-0.5 rounded-md border-2 border-lime bg-lime/20 pointer-events-none"
                    style={{ left: pct(Math.max(0, preview.start)), width: pct(Math.min(DAY_MIN, preview.end) - Math.max(0, preview.start)) }}
                  />
                )}
                {date === today && <span aria-hidden className="absolute inset-y-0 w-0.5 bg-lime pointer-events-none" style={{ left: pct(nowMin) }} />}
              </div>
              <button
                type="button"
                aria-label={`add time on ${shortDayLabel(date)}`}
                onClick={() => {
                  const start = date === today ? Math.max(0, snapDown(nowMin) - 30) : 12 * 60
                  setEditing({ draft: { date, range: { start, end: start + 30 }, labelId: '', note: '' } })
                }}
                className="w-8 h-8 rounded-lg bg-transparent border-[1.5px] border-dashed border-line-strong text-muted p-0"
              >
                +
              </button>
            </div>
          )
        })}
        <div className={`grid gap-2.5 ${columns}`}>
          {many && <span />}
          <div className="relative h-4">
            {TICKS.map((t) => (
              <span key={t} className="absolute font-mono text-[10px] text-muted" style={{ left: `${(t / 24) * 100}%`, transform: `translateX(-${(t / 24) * 100}%)` }}>
                {hourLabel((t + dayStartHour) % 24)}
              </span>
            ))}
          </div>
        </div>
      </div>

      {editing && (
        <BlockEditor
          key={`${editing.id ?? 'new'}-${editing.draft.date}-${editing.draft.range.start}`}
          draft={editing.draft}
          dayStartHour={dayStartHour}
          existing={!!editing.id}
          onSave={save}
          onDelete={() => {
            if (user && editing.id) deleteEntry(user.uid, editing.id)
            setEditing(null)
          }}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  )
}
