
import { deleteField, documentId, where } from 'firebase/firestore'
import { format } from 'date-fns'
import { TopThree } from '../components/dashboard/TopThree'
import { Rituals, type RitualView } from '../components/dashboard/Rituals'
import { SpentToday } from '../components/dashboard/SpentToday'
import { TinyTodos } from '../components/dashboard/TinyTodos'
import { WeekSnapshot } from '../components/dashboard/WeekSnapshot'
import { Legend } from '../components/day/Legend'
import { Timeline } from '../components/timeline/Timeline'
import { Segmented } from '../components/ui/Segmented'
import { loadingCls, pageTitleCls } from '../components/ui/formClasses'
import { useCollection } from '../hooks/useCollection'
import { useDay } from '../hooks/useDay'
import { useEntries } from '../hooks/useEntries'
import { useNow } from '../hooks/useNow'
import { useUserDoc } from '../hooks/useUserDoc'
import { dayEndsAt, dayKey, formatDuration, formatTime, hourLabel, shiftKey, weekRange } from '../lib/dates'
import { habitStreak, missedYesterday, sumAmounts, type HabitDay } from '../lib/metrics'
import { appliesOn } from '../lib/rituals-core'
import { minutesByLabel, toHours } from '../lib/timeline'
import type { DayDoc, Expense, Ritual } from '../types'

export default function Dashboard() {
  const { settings } = useUserDoc()
  const now = useNow()
  const start = settings.dayStartHour
  const today = dayKey(now, start)
  const { day, loading, patch } = useDay(today)
  const week = weekRange(today, settings.weekStartsOn)
  const yesterday = shiftKey(today, -1)
  const { entries } = useEntries(week.start < yesterday ? week.start : yesterday, shiftKey(today, 1))

  const histFrom = shiftKey(today, -60)
  const { items: history } = useCollection<Partial<DayDoc>>(
    'days',
    [where(documentId(), '>=', histFrom), where(documentId(), '<=', today)],
    histFrom + today,
  )
  const { items: allRituals } = useCollection<Omit<Ritual, 'id'>>('rituals')
  const { items: todayExpenses } = useCollection<Omit<Expense, 'id'>>('expenses', [where('date', '==', today)], today)

  const byDate = new Map(history.map((d) => [d.id, d]))
  const getDay = (offset: number): HabitDay | undefined => byDate.get(shiftKey(today, -offset))

  const mvdIds = settings.mvdRitualIds
  const rituals: RitualView[] = allRituals
    .filter((r) => !r.archived && appliesOn(r, today) && (!day.mvd || !mvdIds || mvdIds.includes(r.id)))
    .sort((a, b) => a.order - b.order)
    .map((habit) => {
      const scheduled = (offset: number) => appliesOn(habit, shiftKey(today, -offset))
      return {
        habit,
        done: !!day.habits[habit.id],
        streak: habitStreak(habit.id, getDay, scheduled),
        missed: missedYesterday(habit.id, getDay, scheduled),
      }
    })

  const weekMinutes = minutesByLabel(entries.filter((e) => e.date >= week.start && e.date <= today), start)
  const weekHours = Object.fromEntries(Object.entries(weekMinutes).map(([id, m]) => [id, toHours(m)]))

  const toggleRitual = (ritual: Ritual, done: boolean) => void patch({ habits: { [ritual.id]: done ? (day.mvd ? 'tiny' : 'full') : deleteField() } })
  const ritualsCard = <Rituals mvd={day.mvd} rituals={rituals} onToggle={toggleRitual} />
  const strip = (
    <section className="bg-surface border-[1.5px] border-line rounded-card px-5 py-[18px] flex flex-col gap-2.5">
      <div className="flex flex-wrap justify-between items-center gap-2.5">
        <h2 className="m-0 font-display text-[20px] font-extrabold tracking-[-0.02em]">tracked hours</h2>
        <Legend />
      </div>
      <Timeline dates={[today]} entries={entries} today={today} now={now} dayStartHour={start} />
    </section>
  )

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-baseline gap-3.5">
          <span className="font-display text-[34px] font-extrabold tracking-[-0.03em]">{formatTime(now)}</span>
          <span className="font-mono text-xs tracking-[0.06em] text-muted">
            {format(now, 'EEE d MMM yyyy').toUpperCase()} · WK {format(now, 'II')}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Segmented
            label="Day mode"
            value={day.mvd ? 'mvd' : 'full'}
            onChange={(v) => void patch({ mvd: v === 'mvd' })}
            options={[
              { value: 'full', label: 'full day' },
              { value: 'mvd', label: 'minimum viable day', activeBg: '#B8A6FF' },
            ]}
          />
          {!day.mvd && (
            <button
              type="button"
              onClick={() => window.dispatchEvent(new Event('mc:capture'))}
              className="min-h-[46px] flex items-center gap-2.5 px-3.5 rounded-btn bg-lime border-0 text-ink font-extrabold text-sm shadow-hard-lilac"
            >
              + capture
              <span className="font-mono text-[11px] font-semibold bg-ink/10 rounded-md px-1.5 py-[3px]">ctrl K</span>
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <p className={loadingCls}>LOADING…</p>
      ) : day.mvd ? (
        <>
          <div className="flex items-center gap-3.5 bg-college text-ink rounded-2xl px-[18px] py-3.5">
            <span className="font-mono text-[11px] font-semibold tracking-[0.08em] bg-ink text-college px-[9px] py-[5px] rounded-[7px] -rotate-3">MVD ON</span>
            <span className="text-[15px] font-semibold">rough day? tiny wins only. nothing to lose today.</span>
          </div>
          {ritualsCard}
          {strip}
          <TinyTodos todos={day.mvdTodos ?? []} onChange={(mvdTodos) => void patch({ mvdTodos })} />
        </>
      ) : (
        <>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h1 className={pageTitleCls}>
              main character hours, <span className="text-college">{settings.name}.</span>
            </h1>
            <div className="flex flex-col items-end gap-1">
              <span className="font-display text-[26px] font-extrabold text-lime">{formatDuration(dayEndsAt(today, start).getTime() - now.getTime())} left</span>
              <span className="font-mono text-[11px] text-muted">day resets at {start === 0 ? '24' : hourLabel(start)}:00</span>
            </div>
          </div>
          {strip}
          <div className="flex flex-wrap gap-[22px] items-start">
            <div className="flex-[3_1_440px] min-w-0 flex flex-col gap-[22px]">
              <TopThree today={today} />
              <WeekSnapshot spent={weekHours} />
            </div>
            <div className="flex-[2_1_320px] min-w-0 flex flex-col gap-[22px]">
              {ritualsCard}
              <SpentToday total={sumAmounts(todayExpenses)} count={todayExpenses.length} />
            </div>
          </div>
        </>
      )}
    </>
  )
}
