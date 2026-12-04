import { useState } from 'react'
import { documentId, where } from 'firebase/firestore'
import { format, parseISO } from 'date-fns'
import { useCollection } from '../../hooks/useCollection'
import { useNow } from '../../hooks/useNow'
import { useTasks } from '../../hooks/useTasks'
import { useUserDoc } from '../../hooks/useUserDoc'
import { useGoals } from '../../hooks/useGoals'
import { goalProgress } from '../../lib/goals-core'
import { shiftPeriod } from '../../lib/plans-core'
import { moodColor, monthCells, writtenWins } from '../../lib/review-core'
import { Segmented } from '../ui/Segmented'
import type { DayDoc, MonthDoc } from '../../types'
import { Card } from '../ui/Card'
import { cardTitleCls, loadingCls } from '../ui/formClasses'
import { Modal } from '../ui/Modal'
import { Arrows } from './Arrows'
import { Capsule } from './Capsule'

export function Month({ today }: { today: string }) {
  const { settings } = useUserDoc()
  const now = useNow()
  const thisMonth = today.slice(0, 7)
  const [month, setMonth] = useState(thisMonth)
  const [reading, setReading] = useState<string | null>(null)
  const [colorBy, setColorBy] = useState<'mood' | 'satisfaction'>('mood')
  const previous = shiftPeriod('month', month, -1)

  const { items: days, loading } = useCollection<Partial<DayDoc>>('days', [where(documentId(), '>=', `${month}-01`), where(documentId(), '<=', `${month}-31`)], month)
  const { goals, milestones } = useGoals()
  const { items: months } = useCollection<MonthDoc>('months')
  const { tasks } = useTasks()

  const byDate = new Map(days.map((d) => [d.id, d]))
  const monthGoals = goals.filter((g) => g.month === month)
  const completed = monthGoals.filter((g) => goalProgress(g, milestones, tasks).complete)
  const capsuleOf = (m: string) => months.find((x) => x.id === m)?.capsule
  const letter = capsuleOf(previous)

  const day = reading ? byDate.get(reading) : undefined
  const dayWins = reading ? writtenWins(reading, day) : []
  const written = [
    ['learned', day?.review?.learned],
    ["what's next", day?.review?.next],
  ].filter((x): x is [string, string] => !!x[1])
  const empty = !day?.vibe && !day?.satisfaction && !day?.prompts?.length && !day?.journal && dayWins.length === 0 && written.length === 0

  return (
    <div className="flex flex-col gap-4">
      <Arrows
        title={format(parseISO(`${month}-01`), 'MMMM yyyy').toUpperCase()}
        onEarlier={() => setMonth(previous)}
        onLater={() => setMonth(shiftPeriod('month', month, 1))}
        laterDisabled={month >= thisMonth}
      />
      {loading ? (
        <p className={loadingCls}>LOADING…</p>
      ) : (
        <div className="grid gap-[22px] items-start [grid-template-columns:repeat(auto-fit,minmax(min(360px,100%),1fr))]">
          <Card className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className={cardTitleCls}>mood mosaic</h2>
              <Segmented
                label="Colour by"
                value={colorBy}
                onChange={setColorBy}
                options={[
                  { value: 'mood', label: 'mood' },
                  { value: 'satisfaction', label: 'satisfaction' },
                ]}
              />
            </div>
            <div className="grid grid-cols-7 gap-1.5">
              {monthCells(month, settings.weekStartsOn).map((key, i) => {
                if (!key) return <span key={`blank-${i}`} />
                const max = colorBy === 'mood' ? 5 : 10
                const score = colorBy === 'mood' ? byDate.get(key)?.vibe?.mood : byDate.get(key)?.satisfaction
                return (
                  <button
                    key={key}
                    type="button"
                    disabled={key > today}
                    aria-label={`${format(parseISO(key), 'd MMMM')}${score ? `, ${colorBy} ${score} of ${max}` : ''}`}
                    onClick={() => setReading(key)}
                    className={`aspect-square rounded-lg font-mono text-xs font-semibold disabled:opacity-30 ${score ? 'border-0 text-ink' : 'bg-transparent border-[1.5px] border-dashed border-line text-muted'}`}
                    style={score ? { background: moodColor(score, max) } : undefined}
                  >
                    {Number(key.slice(8))}
                  </button>
                )
              })}
            </div>
            <span className="text-xs text-muted">tap a day to read it back.</span>
          </Card>

          <div className="flex flex-col gap-[22px]">
            <Card className="flex flex-col gap-2">
              <h2 className={cardTitleCls}>goals completed</h2>
              {completed.length === 0 ? (
                <p className="m-0 text-sm text-muted">{monthGoals.length === 0 ? 'no goals this month.' : 'still cooking. no rush.'}</p>
              ) : (
                completed.map((p) => (
                  <span key={p.id} className="text-sm font-semibold">
                    {p.title}
                  </span>
                ))
              )}
            </Card>
            {month === thisMonth && letter && now.getTime() >= letter.unlocksAt && (
              <Card className="flex flex-col gap-2 border-2 border-lime">
                <h2 className={cardTitleCls}>a letter from last month</h2>
                <p className="m-0 text-[15px] whitespace-pre-wrap break-words">{letter.text}</p>
              </Card>
            )}
            <Capsule key={month} month={month} current={month === thisMonth} capsule={capsuleOf(month)} now={now.getTime()} />
          </div>
        </div>
      )}

      <Modal open={reading !== null} onClose={() => setReading(null)} title="day review">
        {reading && (
          <div className="flex flex-col gap-3 max-h-[60vh] overflow-y-auto">
            <h2 className={cardTitleCls}>{format(parseISO(reading), 'EEEE d MMMM').toLowerCase()}</h2>
            {day?.vibe && (
              <p className="m-0 text-sm">
                mood {day.vibe.mood ?? '–'} · energy {day.vibe.energy ?? '–'}
                {day.vibe.word ? ` · “${day.vibe.word}”` : ''}
              </p>
            )}
            {day?.satisfaction && <p className="m-0 text-sm">satisfaction {day.satisfaction} of 10</p>}
            {written.map(([q, a]) => (
              <div key={q} className="flex flex-col">
                <span className="text-xs text-muted">{q}</span>
                <span className="text-sm break-words">{a}</span>
              </div>
            ))}
            {(day?.prompts ?? []).map((p) => (
              <div key={p.q} className="flex flex-col">
                <span className="text-xs text-muted">{p.q}</span>
                <span className="text-sm">{p.a}</span>
              </div>
            ))}
            {day?.journal &&
              [day.journal.win, day.journal.lesson, day.journal.tomorrow].filter(Boolean).map((line, i) => (
                <span key={i} className="text-sm text-text-soft">
                  {line}
                </span>
              ))}
            {dayWins.length > 0 && <p className="m-0 text-sm">wins: {dayWins.map((w) => w.text).join(' · ')}</p>}
            {empty && <p className="m-0 text-sm text-muted">nothing written that day. that’s fine.</p>}
          </div>
        )}
      </Modal>
    </div>
  )
}
