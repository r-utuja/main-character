import { useState } from 'react'
import { doc, updateDoc, where } from 'firebase/firestore'
import { useAuth } from '../../hooks/useAuth'
import { useCollection } from '../../hooks/useCollection'
import { useDay } from '../../hooks/useDay'
import { useLabels } from '../../hooks/useLabels'
import { useTasks } from '../../hooks/useTasks'
import { useUserDoc } from '../../hooks/useUserDoc'
import { db } from '../../lib/firebase'
import { countedSessions, formatINR, sumAmounts } from '../../lib/metrics'
import { minutesByLabel, pieTotals, toHours } from '../../lib/timeline'
import { useEntries } from '../../hooks/useEntries'
import { MOODS, pickPrompts, SEED_PROMPTS, winsFor, withAnswer, type Answer } from '../../lib/review-core'
import { appliesOn } from '../../lib/rituals-core'
import { safeWrite } from '../../lib/write'
import type { Expense, Parked, Ritual, Session, Vibe } from '../../types'
import { QuickAdd } from '../tasks/QuickAddTask'
import { Button } from '../ui/Button'
import { Card } from '../ui/Card'
import { cardTitleCls, capsCls, loadingCls } from '../ui/formClasses'
import { Deck, type WrappedCard } from './Deck'
import { SaveInput } from './SaveInput'

function Scale({ label, value, onPick }: { label: string; value?: number; onPick: (n: number) => void }) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className={capsCls}>{label}</span>
      <div role="group" aria-label={label} className="flex gap-2">
        {MOODS.map((color, i) => (
          <button
            key={color}
            type="button"
            aria-pressed={value === i + 1}
            aria-label={`${label} ${i + 1} of 5`}
            onClick={() => onPick(i + 1)}
            className={`flex-1 h-12 rounded-xl font-mono text-sm font-semibold text-ink border-2 ${value === i + 1 ? 'border-text -rotate-3' : 'border-transparent opacity-60'}`}
            style={{ background: color }}
          >
            {i + 1}
          </button>
        ))}
      </div>
    </div>
  )
}

export function Today({ today }: { today: string }) {
  const { user } = useAuth()
  const uid = user?.uid
  const { settings } = useUserDoc()
  const { day, loading, patch } = useDay(today)
  const { tasks } = useTasks()
  const { byId } = useLabels('activity')
  const { items: rituals } = useCollection<Omit<Ritual, 'id'>>('rituals')
  const { items: sessions } = useCollection<Session>('sessions', [where('date', '==', today)], today)
  const { items: expenses } = useCollection<Omit<Expense, 'id'>>('expenses', [where('date', '==', today)], today)
  const { items: parked } = useCollection<Omit<Parked, 'id'>>('parked')
  const deck = settings.promptDeck ?? SEED_PROMPTS
  const [drawn, setDrawn] = useState<string[] | null>(null)

  const { entries } = useEntries(today, today)

  if (loading) return <p className={loadingCls}>LOADING…</p>

  const answers: Answer[] = day.prompts ?? []
  const answerOf = (q: string) => answers.find((x) => x.q === q)?.a ?? ''
  const save = (q: string, a: string) => void patch({ prompts: withAnswer(answers, q, a) })
  const saveVibe = (vibe: Vibe) => void patch({ vibe })
  // keep the drawn cards stable while typing; shuffle draws new ones
  const questions = drawn ?? pickPrompts(deck, 3, seeded(today))

  const slices = pieTotals(minutesByLabel(entries, settings.dayStartHour))
  const tracked = slices.reduce((s, x) => s + x.minutes, 0)
  const hourLines = slices.slice(0, 4).map((x) => `${byId.get(x.labelId)?.name ?? 'no label'} · ${toHours(x.minutes)}h`)
  const counted = countedSessions(sessions)
  const wins = winsFor(today, tasks, day.wins, settings.dayStartHour)
  const doneToday = wins.filter((w) => w.id.startsWith('task:'))
  const kept = rituals.filter((r) => !r.archived && appliesOn(r, today) && day.habits[r.id])

  const wrapped: Omit<WrappedCard, 'extra'>[] = [
    { title: 'your hours', big: `${toHours(tracked)}h tracked`, sub: hourLines.join('\n') || 'the day is still unwritten.', bg: '#B8A6FF' },
    { title: 'focus', big: `${counted.length} pomodoro${counted.length === 1 ? '' : 's'}`, sub: `${counted.reduce((s, x) => s + x.minutes, 0)} minutes locked in`, bg: '#86CBFF' },
    { title: 'to-dos', big: `${doneToday.length} done`, sub: doneToday.slice(0, 4).map((w) => w.text).join('\n') || 'resting counts too.', bg: '#CDF56A' },
    { title: 'rituals', big: `${kept.length} kept`, sub: kept.map((r) => r.name).join(' · ') || 'tomorrow is right there.', bg: '#FF8FB8' },
    { title: 'money', big: formatINR(sumAmounts(expenses), settings.currency), sub: `${expenses.length} ${expenses.length === 1 ? 'entry' : 'entries'} today`, bg: '#FFA36C' },
  ]
  const asks = ['best hour of the day?', 'what did you lock in on?', 'which one felt best?', 'which ritual helped most?', 'worth it?']

  const openParked = parked.filter((p) => !p.cleared).sort((a, b) => a.createdAt - b.createdAt)

  return (
    <div className="grid gap-[22px] items-start [grid-template-columns:repeat(auto-fit,minmax(min(360px,100%),1fr))]">
      <Card className="flex flex-col gap-4">
        <h2 className={cardTitleCls}>vibe check</h2>
        <Scale label="MOOD" value={day.vibe?.mood} onPick={(mood) => saveVibe({ mood })} />
        <Scale label="ENERGY" value={day.vibe?.energy} onPick={(energy) => saveVibe({ energy })} />
        <SaveInput key={day.vibe?.word ?? ''} label="your day in one word" value={day.vibe?.word ?? ''} onSave={(word) => saveVibe({ word: word.trim() })} />
      </Card>

      {settings.dayWrapped && (
        <section className="flex flex-col gap-3">
          <h2 className={cardTitleCls}>day wrapped</h2>
          <Deck cards={wrapped.map((c, i) => ({ ...c, extra: <SaveInput key={asks[i]} label={asks[i]} value={answerOf(asks[i])} onSave={(a) => save(asks[i], a)} /> }))} />
        </section>
      )}

      <Card className="flex flex-col gap-3">
        <div className="flex justify-between items-center gap-3">
          <h2 className={cardTitleCls}>prompt deck</h2>
          <Button variant="ghost" onClick={() => setDrawn(pickPrompts(deck, 3))}>
            shuffle
          </Button>
        </div>
        {questions.length === 0 && <p className="m-0 text-sm text-muted">your deck is empty. add prompts in settings.</p>}
        {questions.map((q) => (
          <div key={q} className="flex flex-col gap-1.5">
            <span className="text-sm font-semibold">{q}</span>
            <SaveInput label="optional" value={answerOf(q)} onSave={(a) => save(q, a)} />
          </div>
        ))}
      </Card>

      <Card className="flex flex-col gap-3">
        <h2 className={cardTitleCls}>wins jar</h2>
        {wins.length === 0 ? (
          <p className="m-0 text-sm text-muted">empty for now. finished to-dos drop in by themselves.</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {wins.map((w, i) => (
              <span key={w.id} className={`bg-lime text-ink rounded-full px-3 py-1.5 text-[13px] font-bold ${i % 2 ? 'rotate-1' : '-rotate-1'}`}>
                {w.text}
              </span>
            ))}
          </div>
        )}
        <QuickAdd placeholder="add a win by hand" onAdd={(text) => void patch({ wins: [...(day.wins ?? []), text] })} />
      </Card>

      {openParked.length > 0 && (
        <Card className="flex flex-col gap-3">
          <h2 className={cardTitleCls}>parked thoughts</h2>
          <div className="flex gap-1.5 flex-wrap">
            {openParked.map((p) => (
              <button
                key={p.id}
                type="button"
                title="tap to clear"
                onClick={() => uid && void safeWrite(() => updateDoc(doc(db, 'users', uid, 'parked', p.id), { cleared: true }))}
                className="text-[12.5px] font-medium bg-surface-2 border border-dashed border-line-strong rounded-full px-[11px] py-2 text-text"
              >
                {p.text}
              </button>
            ))}
          </div>
          <span className="text-xs text-muted">tap one once it’s handled.</span>
        </Card>
      )}
    </div>
  )
}

/** Same date, same first draw. */
function seeded(key: string): () => number {
  let n = [...key].reduce((s, c) => (s * 31 + c.charCodeAt(0)) % 233280, 7)
  return () => {
    n = (n * 9301 + 49297) % 233280
    return n / 233280
  }
}
