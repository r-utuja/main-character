import { useEffect, useState } from 'react'
import { addDoc, collection } from 'firebase/firestore'
import { Modal } from '../ui/Modal'
import { Segmented } from '../ui/Segmented'
import { fieldCls } from '../ui/formClasses'
import { useAuth } from '../../hooks/useAuth'
import { useLabels } from '../../hooks/useLabels'
import { useUserDoc } from '../../hooks/useUserDoc'
import { dayKey } from '../../lib/dates'
import { db } from '../../lib/firebase'
import { addPlan } from '../../lib/plans'
import { periodFor, periodRange } from '../../lib/plans-core'
import { addTask } from '../../lib/tasks'
import { defaultPriorityId } from '../../lib/tasks-core'
import { toast } from '../../lib/toast'
import { safeWrite } from '../../lib/write'
import type { Horizon } from '../../types'

type Kind = 'todo' | 'plan' | 'expense' | 'thought'

const TABS: { kind: Kind; label: string; hint: string }[] = [
  { kind: 'todo', label: 'to-do', hint: 'lands in to do' },
  { kind: 'plan', label: 'plan', hint: 'a goal with a deadline' },
  { kind: 'expense', label: 'expense', hint: 'start with the amount, like 120 chai' },
  { kind: 'thought', label: 'thought', hint: 'parks it for the daily review' },
]

/** Ctrl+K (or the capture button) from any page: one input, four destinations. */
export function QuickCapture() {
  const { user } = useAuth()
  const { settings } = useUserDoc()
  const [open, setOpen] = useState(false)
  const [kind, setKind] = useState<Kind>('todo')
  const [horizon, setHorizon] = useState<Horizon>('week')
  const [deadline, setDeadline] = useState('')
  const [text, setText] = useState('')
  const priorities = useLabels('priority')
  const money = useLabels('money')

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setOpen(true)
      }
    }
    const onOpen = () => setOpen(true)
    window.addEventListener('keydown', onKey)
    window.addEventListener('mc:capture', onOpen)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('mc:capture', onOpen)
    }
  }, [])

  const close = () => {
    setOpen(false)
    setText('')
    setDeadline('')
  }

  const today = dayKey(new Date(), settings.dayStartHour)
  const endOfPeriod = periodRange(horizon, periodFor(horizon, today, settings.weekStartsOn), settings.weekStartsOn).end
  const due = deadline || endOfPeriod

  const submit = async () => {
    const value = text.trim()
    const uid = user?.uid
    if (!value || !uid) return

    if (kind === 'todo') {
      // a timestamp as order puts new captures at the end of their group
      const ok = await addTask(uid, { title: value, order: Date.now(), priorityId: defaultPriorityId(priorities.active) })
      if (!ok) return
      toast('added to your list.')
    } else if (kind === 'plan') {
      const ok = await addPlan(uid, { title: value, horizon, period: periodFor(horizon, due, settings.weekStartsOn), deadline: due })
      if (!ok) return
      toast('plan added.')
    } else if (kind === 'expense') {
      const m = value.match(/^\D{0,4}?\s*(\d[\d,]*)\s*(.*)$/)
      if (!m) {
        toast('start with an amount, like “120 chai”.')
        return
      }
      const amount = parseInt(m[1].replace(/,/g, ''), 10)
      const labelId = money.active.find((l) => l.id === 'money-other')?.id ?? money.active[0]?.id ?? 'money-other'
      const ok = await safeWrite(() => addDoc(collection(db, 'users', uid, 'expenses'), { date: today, ts: new Date().getTime(), amount, labelId, note: m[2].trim() }))
      if (!ok) return
      toast('expense logged.')
    } else {
      const ok = await safeWrite(() => addDoc(collection(db, 'users', uid, 'parked'), { text: value, createdAt: new Date().getTime(), cleared: false }))
      if (!ok) return
      toast('parked. it will be waiting in your review.')
    }
    close()
  }

  return (
    <Modal open={open} onClose={close} title="Quick capture">
      <form
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault()
          void submit()
        }}
      >
        <div role="tablist" aria-label="Capture type" className="flex flex-wrap gap-1.5">
          {TABS.map((t) => (
            <button
              key={t.kind}
              type="button"
              role="tab"
              aria-selected={kind === t.kind}
              onClick={() => setKind(t.kind)}
              className={`min-h-[40px] px-4 rounded-full text-[13px] font-bold ${kind === t.kind ? 'bg-lime text-ink border-0' : 'bg-transparent text-text-soft border-[1.5px] border-line-strong'}`}
            >
              {t.label}
            </button>
          ))}
        </div>
        <input
          autoFocus
          value={text}
          onChange={(e) => setText(e.target.value)}
          aria-label="capture"
          placeholder="type it, press enter"
          className="min-h-[56px] rounded-btn bg-ink border-[1.5px] border-line-strong px-4 text-base text-text"
        />
        {kind === 'plan' && (
          <div className="flex flex-wrap items-center gap-3">
            <Segmented
              label="Horizon"
              value={horizon}
              onChange={(h) => {
                setHorizon(h)
                setDeadline('')
              }}
              options={[
                { value: 'day', label: 'today' },
                { value: 'week', label: 'this week' },
                { value: 'month', label: 'this month' },
              ]}
            />
            <input type="date" aria-label="deadline" value={due} onChange={(e) => setDeadline(e.target.value)} className={`${fieldCls} !w-44 font-mono`} />
          </div>
        )}
        <div className="flex justify-between font-mono text-[11px] text-muted">
          <span>{TABS.find((t) => t.kind === kind)?.hint}</span>
          <span>enter to save · esc to close</span>
        </div>
      </form>
    </Modal>
  )
}
