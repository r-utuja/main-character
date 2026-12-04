import { useLabels } from '../../hooks/useLabels'
import { hourLabel, hourOrder } from '../../lib/dates'
import { slotLook, slotName } from '../../lib/slots'
import type { DayDoc } from '../../types'
import { Legend } from './Legend'

interface Props {
  day: DayDoc
  dayStartHour: number
  now: Date
  onCellClick: (hour: number) => void
}

/** One row of 24 cells: what actually happened today. */
export function DayStrip({ day, dayStartHour, now, onCellClick }: Props) {
  const { byId } = useLabels('activity')
  const order = hourOrder(dayStartHour)
  const nowHour = now.getHours()

  return (
    <section className="bg-surface border-[1.5px] border-line rounded-card px-5 py-[18px] flex flex-col gap-2.5">
      <div className="flex flex-wrap justify-between items-center gap-2.5">
        <h2 className="m-0 font-display text-[20px] font-extrabold tracking-[-0.02em]">tracked hours</h2>
        <Legend />
      </div>
      <div className="overflow-x-auto py-0.5">
        <div className="min-w-[640px] flex gap-[3px]">
          {order.map((h) => {
            const slot = day.actual[String(h)]
            const look = slotLook(slot, byId)
            const isNow = h === nowHour
            return (
              <div key={h} className="flex-1 flex flex-col gap-1.5">
                <button
                  type="button"
                  aria-label={`${hourLabel(h)}:00 ${slotName(slot, byId)}`}
                  title={slot?.label || slotName(slot, byId)}
                  onClick={() => onCellClick(h)}
                  className={`h-11 rounded-[6px] box-border p-0 ${look.className}`}
                  style={{ ...look.style, ...(isNow ? { outline: '2px solid rgb(var(--accent))', outlineOffset: 1 } : null) }}
                />
                <span className={`text-center font-mono text-[10px] ${isNow ? 'text-lime font-semibold' : 'text-muted'}`}>{hourLabel(h)}</span>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
