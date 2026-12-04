import { useState } from 'react'
import { doc, documentId, setDoc, where } from 'firebase/firestore'
import { format, parseISO } from 'date-fns'
import { useAuth } from '../../hooks/useAuth'
import { useCollection } from '../../hooks/useCollection'
import { useLabels } from '../../hooks/useLabels'
import { useTasks } from '../../hooks/useTasks'
import { useUserDoc } from '../../hooks/useUserDoc'
import { dayKey, hourLabel, lastKeys, shiftKey, weekRange } from '../../lib/dates'
import { db } from '../../lib/firebase'
import { expenseLabelId, labelTotals, peakWindowStart } from '../../lib/metrics'
import { minutesByLabel, pieTotals, toHours } from '../../lib/timeline'
import { useEntries } from '../../hooks/useEntries'
import { periodFor } from '../../lib/plans-core'
import { bestKey, longestRun, weekWrappedOpen, winsFor } from '../../lib/review-core'
import { appliesOn } from '../../lib/rituals-core'
import { safeWrite } from '../../lib/write'
import type { DayDoc, Expense, Ritual, Session, WeekDoc } from '../../types'
import { Card } from '../ui/Card'
import { loadingCls } from '../ui/formClasses'
import { Arrows } from './Arrows'
import { Deck, type WrappedCard } from './Deck'

export function Week({ today }: { today: string }) {
  const { user } = useAuth()
  const { settings } = useUserDoc()
  const wso = settings.weekStartsOn
  const [anchor, setAnchor] = useState(today)
  const { start, end } = weekRange(anchor, wso)
  const weekId = periodFor('week', start, wso)
  const keys = lastKeys(end, 7)

  const activity = useLabels('activity')
  const money = useLabels('money')
  const { tasks } = useTasks()
  const { items: days, loading } = useCollection<Partial<DayDoc>>('days', [where(documentId(), '>=', start), where(documentId(), '<=', end)], start)
  const { items: sessions } = useCollection<Session>('sessions', [where('date', '>=', start), where('date', '<=', end)], start)
  const { items: expenses } = useCollection<Omit<Expense, 'id'>>('expenses', [where('date', '>=', start), where('date', '<=', end)], start)
  const { items: rituals } = useCollection<Omit<Ritual, 'id'>>('rituals')
  const { items: weeks } = useCollection<WeekDoc>('weeks')

  const byDate = new Map(days.map((d) => [d.id, d]))
  const { entries } = useEntries(start, end)
  const open = weekWrappedOpen(today, start, wso)

  const slices = pieTotals(minutesByLabel(entries, settings.dayStartHour))
  const tracked = slices.reduce((s, x) => s + x.minutes, 0)
  const isLeak = (id: string) => !!activity.byId.get(id)?.isLeak
  const top = slices.find((s) => s.labelId && !isLeak(s.labelId))
  const peak = peakWindowStart(sessions)
  const wins = keys.flatMap((k) => winsFor(k, tasks, byDate.get(k)?.wins, settings.dayStartHour))
  const productive = bestKey(keys, (k) => {
    const mine = entries.filter((e) => e.date === k && !isLeak(e.labelId ?? ''))
    const hours = Object.values(minutesByLabel(mine, settings.dayStartHour)).reduce((s, m) => s + m, 0) / 60
    return hours + tasks.filter((t) => t.status === 'done' && t.doneAt && dayKey(new Date(t.doneAt), settings.dayStartHour) === k).length
  })
  const streak = rituals
    .map((r) => {
      const scheduled = keys.filter((k) => appliesOn(r, k))
      return { name: r.name, run: longestRun(scheduled, (k) => !!byDate.get(k)?.habits?.[r.id]) }
    })
    .sort((a, b) => b.run - a.run)[0]
  const spend = Object.entries(labelTotals(expenses.map((e) => ({ ...e, labelId: expenseLabelId(e) })))).sort((a, b) => b[1] - a[1])[0]
  const highlightId = weeks.find((w) => w.id === weekId)?.highlightWinId
  const highlight = wins.find((w) => w.id === highlightId)

  const pick = (id: string) => {
    if (user) void safeWrite(() => setDoc(doc(db, 'users', user.uid, 'weeks', weekId), { highlightWinId: id }, { merge: true }))
  }

  const cards: WrappedCard[] = [
    { title: 'total tracked', big: `${toHours(tracked)}h`, sub: 'every logged hour this week', bg: '#B8A6FF' },
    { title: 'top label', big: top ? (activity.byId.get(top.labelId)?.name ?? 'no label') : 'wide open', sub: top ? `${toHours(top.minutes)} hours` : 'nothing logged yet', bg: (top && activity.byId.get(top.labelId)?.color) || '#86CBFF' },
    { title: 'best focus hour', big: peak === null ? 'tbd' : `${hourLabel(peak)}:00`, sub: peak === null ? 'no focus sessions this week' : 'the start of your strongest 3 hours', bg: '#86CBFF' },
    { title: 'most productive day', big: productive ? format(parseISO(productive), 'EEEE').toLowerCase() : 'any of them', sub: 'tracked hours plus to-dos finished', bg: '#CDF56A' },
    { title: 'longest ritual streak', big: streak?.run ? `${streak.run} in a row` : 'fresh start', sub: streak?.run ? streak.name : 'next week is a clean slate', bg: '#FF8FB8' },
    { title: 'top money label', big: spend ? (money.byId.get(spend[0])?.name ?? 'no label') : 'nothing spent', sub: spend ? `${settings.currency}${Math.round(spend[1]).toLocaleString('en-IN')}` : undefined, bg: '#FFA36C' },
    { title: 'wins', big: `${wins.length} in the jar`, sub: wins.slice(-4).map((w) => w.text).join('\n') || undefined, bg: '#FFE27A' },
    {
      title: 'your main character moment',
      big: highlight?.text ?? 'pick one',
      sub: wins.length === 0 ? 'no wins to pick from yet.' : undefined,
      bg: '#CDF56A',
      extra: (
        <div className="flex flex-wrap gap-2">
          {wins.map((w) => (
            <button
              key={w.id}
              type="button"
              aria-pressed={w.id === highlightId}
              onClick={() => pick(w.id)}
              className={`min-h-[40px] rounded-full px-3 text-[13px] font-bold ${w.id === highlightId ? 'bg-lime text-ink border-0' : 'bg-transparent text-text border-[1.5px] border-line-strong'}`}
            >
              {w.text}
            </button>
          ))}
        </div>
      ),
    },
  ]

  return (
    <div className="flex flex-col gap-4">
      <Arrows
        title={`WEEK OF ${format(parseISO(start), 'd MMM').toUpperCase()}`}
        onEarlier={() => setAnchor(shiftKey(start, -7))}
        onLater={() => setAnchor(shiftKey(start, 7))}
        laterDisabled={end >= today}
      />
      {loading ? (
        <p className={loadingCls}>LOADING…</p>
      ) : open ? (
        <Deck key={weekId} cards={cards} />
      ) : (
        <Card className="max-w-[560px]">
          <p className="m-0 text-sm text-text-soft">your weekly wrapped opens on {format(parseISO(end), 'EEEE d MMM').toLowerCase()}. past weeks are a tap away.</p>
        </Card>
      )}
    </div>
  )
}
