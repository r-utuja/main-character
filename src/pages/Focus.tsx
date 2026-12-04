import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { addDoc, collection, doc, updateDoc, where } from 'firebase/firestore'
import { format } from 'date-fns'
import { useAuth } from '../hooks/useAuth'
import { useCollection } from '../hooks/useCollection'
import { useLabels } from '../hooks/useLabels'
import { useTasks } from '../hooks/useTasks'
import { sortTasks } from '../lib/tasks-core'
import { useNow } from '../hooks/useNow'
import { useTimer } from '../hooks/useTimer'
import { useUserDoc } from '../hooks/useUserDoc'
import { LabelPicker } from '../components/labels/LabelPicker'
import { Button } from '../components/ui/Button'
import { Modal } from '../components/ui/Modal'
import { dayKey, formatDuration, formatTime } from '../lib/dates'
import { countedSessions, focusedMinutes } from '../lib/metrics'
import { setStatus } from '../lib/tasks'
import { db } from '../lib/firebase'
import { formatClock, remainingFor, totalFor } from '../lib/timer'
import { safeWrite } from '../lib/write'
import type { Parked, Session, Task, TimerMode } from '../types'

const MODES: { mode: TimerMode; label: (m: number) => string }[] = [
  { mode: 'focus', label: (m) => `focus · ${m}` },
  { mode: 'short', label: (m) => `break · ${m}` },
  { mode: 'long', label: (m) => `long break · ${m}` },
]

export default function Focus() {
  const { user } = useAuth()
  const { settings } = useUserDoc()
  const pomo = settings.pomodoro
  const { timer, running, toggle, doReset, skip, setMode, setTask, setLabel, finishEarly } = useTimer()
  const [asking, setAsking] = useState<Task | null>(null)
  const [confirmReset, setConfirmReset] = useState(false)
  const now = useNow(running ? 1000 : 60000)
  const today = dayKey(now, settings.dayStartHour)
  const { tasks } = useTasks()
  const priorities = useLabels('priority')
  const open = tasks.filter((t) => !t.archived && (t.status === 'ongoing' || t.status === 'todo'))
  const pickable = [...sortTasks(open.filter((t) => t.status === 'ongoing'), priorities.all), ...sortTasks(open.filter((t) => t.status === 'todo'), priorities.all)]
  const { items: sessions } = useCollection<Session>('sessions', [where('date', '==', today)], today)
  const { items: parked } = useCollection<Parked>('parked')
  const [params] = useSearchParams()
  const [park, setPark] = useState('')

  // /focus?task=<id> preselects that task
  const wantedId = params.get('task')
  const wanted = wantedId ? tasks.find((t) => t.id === wantedId) : undefined
  useEffect(() => {
    if (wanted && timer.taskId !== wanted.id && !(running && timer.mode === 'focus')) {
      setTask({ id: wanted.id, title: wanted.title, labelId: wanted.labelId ?? timer.labelId })
    }
    // run once the wanted task is known
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wanted?.id])

  // Space toggles start/pause when no input is focused
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = document.activeElement
      const typing = el instanceof HTMLElement && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.tagName === 'BUTTON' || el.isContentEditable)
      if (e.code === 'Space' && !typing) {
        e.preventDefault()
        toggle()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const total = totalFor(timer, pomo)
  // the clock tick can be a moment stale right after start, so never show more than the full run
  const remaining = Math.min(total, remainingFor(timer, now.getTime(), pomo))
  const pct = Math.round(Math.min(1, Math.max(0, 1 - remaining / total)) * 100)
  const paused = !running && typeof timer.remainingMs === 'number'

  const sticker = running ? (timer.mode === 'focus' ? 'LOCKED IN' : 'ON BREAK') : 'READY'
  const mins = Math.ceil(remaining / 60000)
  let status: string
  if (timer.mode === 'focus') {
    status = running ? `locked in. ${mins} min to go, you’ve got this.` : paused ? 'paused. pick it back up when you’re ready.' : 'ready when you are. hit start and don’t look back.'
  } else {
    status = timer.mode === 'short' ? 'short break. stand up, water, stretch. no scrolling.' : 'long break. you earned this one.'
  }

  const counted = countedSessions(sessions, settings.pomodoroCountResetAt)
  const doneCount = counted.length
  const doneMin = focusedMinutes(counted)
  const goal = Math.max(1, pomo.dailyGoal)
  const openParked = parked.filter((p) => !p.cleared).sort((a, b) => a.createdAt - b.createdAt)
  const labelId = timer.labelId ?? timer.cat ?? ''

  const doneEarly = () => {
    const task = tasks.find((t) => t.id === timer.taskId && t.status !== 'done')
    finishEarly()
    if (task) setAsking(task)
  }
  const resetCount = () => {
    setConfirmReset(false)
    if (user) void safeWrite(() => updateDoc(doc(db, 'users', user.uid), { pomodoroCountResetAt: Date.now() }))
  }

  const addPark = () => {
    const text = park.trim()
    if (!text || !user) return
    setPark('')
    void safeWrite(() => addDoc(collection(db, 'users', user.uid, 'parked'), { text, createdAt: Date.now(), cleared: false }))
  }
  const clearPark = (id: string) => {
    if (user) void safeWrite(() => updateDoc(doc(db, 'users', user.uid, 'parked', id), { cleared: true }))
  }

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <span className="font-mono text-xs tracking-[0.06em] text-muted">
          {format(now, 'EEE d MMM yyyy').toUpperCase()} · {formatTime(now)}
        </span>
        <Link
          to="/settings"
          className="min-h-[44px] flex items-center gap-2.5 px-3.5 rounded-btn bg-surface border-[1.5px] border-line text-text text-[13px] font-semibold no-underline hover:text-text"
        >
          <span className="font-mono text-xs">
            {pomo.focus} / {pomo.short} / {pomo.long}
          </span>
          <span className="text-muted">long break every {pomo.longEvery}</span>
          <span className="text-lime font-bold">edit</span>
        </Link>
      </div>

      <div className="flex flex-col gap-2.5">
        <h1 className="m-0 font-display text-[60px] leading-[0.92] font-extrabold tracking-[-0.04em]">
          the focus <span className="text-lime">room.</span>
        </h1>
        <span className="text-[15px] text-muted">one task. one timer. phone face down.</span>
      </div>

      <div className="flex flex-wrap gap-6 items-start">
        <section className="relative flex-[3_1_520px] min-w-0 bg-surface border-2 border-lime rounded-[28px] px-8 pt-[34px] pb-[30px] mt-2.5 shadow-[8px_8px_0_rgb(var(--accent))] flex flex-col gap-[22px]">
          <span
            className={`absolute -top-3.5 left-6 font-mono text-xs font-semibold tracking-[0.1em] px-3 py-[7px] rounded-lg -rotate-3 ${
              running ? 'bg-lime text-ink' : 'bg-ink text-lime border-[1.5px] border-lime'
            }`}
          >
            {sticker}
          </span>

          <div role="group" aria-label="Timer mode" className="grid grid-cols-3 gap-2 max-w-[460px]">
            {MODES.map((m) => {
              const on = timer.mode === m.mode
              return (
                <button
                  key={m.mode}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setMode(m.mode)}
                  className={`min-h-[44px] rounded-xl text-[13.5px] font-bold ${on ? 'bg-text text-ink border-0' : 'bg-transparent text-muted border-[1.5px] border-line'}`}
                >
                  {m.label(m.mode === 'focus' ? pomo.focus : m.mode === 'short' ? pomo.short : pomo.long)}
                </button>
              )
            })}
          </div>

          <div className="flex flex-wrap items-end justify-between gap-4">
            <span
              role="timer"
              className="font-display font-extrabold leading-[0.82] tracking-[-0.06em] [font-variant-numeric:tabular-nums] text-[clamp(96px,15vw,200px)]"
            >
              {formatClock(remaining)}
            </span>
            {timer.mode === 'focus' && (running || paused) && (
              <Button variant="ghost" onClick={doneEarly} className="mb-2.5">
                done early
              </Button>
            )}
          </div>

          <div className="flex flex-col gap-2">
            <div className="h-3.5 rounded-[7px] bg-surface-2 overflow-hidden">
              <div className="h-full rounded-[7px]" style={{ width: `${pct}%`, background: timer.mode === 'focus' ? 'rgb(var(--accent))' : '#86CBFF' }} />
            </div>
            <span className="text-sm text-text-soft">{status}</span>
          </div>

          <div className="flex flex-col gap-2.5">
            <span className="font-mono text-[11px] tracking-[0.08em] text-muted">WORKING ON</span>
            {pickable.length === 0 ? (
              <p className="m-0 text-sm text-muted">
                no to-dos yet. add some on the <Link to="/board">board</Link>, or just start.
              </p>
            ) : (
              <div className="grid gap-2.5 max-h-[260px] overflow-y-auto [grid-template-columns:repeat(auto-fit,minmax(min(200px,100%),1fr))]">
                {pickable.map((t) => {
                  const on = timer.taskId === t.id
                  return (
                    <button
                      key={t.id}
                      type="button"
                      aria-pressed={on}
                      onClick={() => setTask({ id: t.id, title: t.title, labelId: t.labelId ?? timer.labelId })}
                      className={`min-h-[72px] text-left flex flex-col items-start justify-between gap-2 px-3.5 py-3 rounded-[14px] text-text ${
                        on ? 'bg-surface-2 border-2 border-lime' : 'bg-[#17151C] border-[1.5px] border-line'
                      }`}
                    >
                      <span className="text-[14.5px] font-bold">{t.title}</span>
                      <span className="font-mono text-[11px] text-muted">{t.status === 'ongoing' ? 'ongoing' : 'to do'}</span>
                    </button>
                  )
                })}
              </div>
            )}
          </div>

          <div className="flex flex-col gap-2">
            <span className="font-mono text-[11px] tracking-[0.08em] text-muted">LOGS AS</span>
            <LabelPicker kind="activity" value={labelId} onChange={setLabel} clearable />
          </div>

          <div className="flex gap-3">
            <button
              type="button"
              onClick={toggle}
              className="flex-1 max-w-[360px] min-h-[60px] rounded-[18px] bg-lime border-0 text-ink font-extrabold text-lg shadow-[5px_5px_0_#B8A6FF]"
            >
              {running ? 'pause' : paused ? 'resume' : 'start'}
            </button>
            <button
              type="button"
              onClick={doReset}
              aria-label="Reset timer"
              className="w-[60px] h-[60px] rounded-[18px] bg-transparent border-2 border-line-strong text-text flex items-center justify-center"
            >
              <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                <path d="M4 12a8 8 0 1 0 2.4-5.7M4 4v4.5h4.5" />
              </svg>
            </button>
            <button
              type="button"
              onClick={skip}
              aria-label="Skip to next"
              className="w-[60px] h-[60px] rounded-[18px] bg-transparent border-2 border-line-strong text-text flex items-center justify-center"
            >
              <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                <path d="M6 5l9 7-9 7zM18 5v14" />
              </svg>
            </button>
          </div>
        </section>

        <div className="flex-[2_1_340px] min-w-0 flex flex-col gap-[22px]">
          <section className="bg-surface border-[1.5px] border-line rounded-card px-5 py-[18px] flex flex-col gap-3">
            <span className="font-mono text-[11px] font-semibold tracking-[0.08em] text-muted">TODAY</span>
            <div className="flex items-baseline gap-2.5">
              <span className="font-display text-[52px] font-extrabold tracking-[-0.04em] leading-none text-lime">{doneCount}</span>
              <span className="font-display text-xl font-bold text-muted">
                pomodoro{doneCount === 1 ? '' : 's'} · {formatDuration(doneMin * 60000)} focused
              </span>
            </div>
            <div className="flex gap-[5px]" role="img" aria-label={`${doneCount} of ${goal} pomodoros done today`}>
              {Array.from({ length: goal }, (_, i) => (
                <span key={i} className="flex-1 h-3 rounded-[3px]" style={{ background: i < doneCount ? 'rgb(var(--accent))' : '#2A2631' }} />
              ))}
            </div>
            <div className="flex justify-between items-center gap-3">
              <span className="text-[12.5px] text-muted">daily goal: {goal}. every one counts.</span>
              <button type="button" onClick={() => setConfirmReset(true)} className="min-h-[36px] px-2 bg-transparent border-0 text-xs font-bold text-muted underline">
                reset
              </button>
            </div>
          </section>

          <section className="bg-surface border-[1.5px] border-line rounded-card px-5 py-[18px] flex flex-col gap-3">
            <label htmlFor="park" className="font-display text-xl font-extrabold tracking-[-0.01em]">
              brain popped a thought? park it.
            </label>
            <form
              className="flex gap-2"
              onSubmit={(e) => {
                e.preventDefault()
                addPark()
              }}
            >
              <input
                id="park"
                type="text"
                value={park}
                onChange={(e) => setPark(e.target.value)}
                placeholder="deal with it after this session…"
                className="flex-1 min-w-0 min-h-[46px] bg-ink border-[1.5px] border-line-strong rounded-xl px-3 text-text text-sm"
              />
              <button type="submit" aria-label="Park thought" className="w-[46px] h-[46px] shrink-0 rounded-xl bg-college border-0 flex items-center justify-center">
                <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#121016" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </svg>
              </button>
            </form>
            <div className="flex gap-1.5 flex-wrap">
              {openParked.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  title="tap to clear"
                  onClick={() => clearPark(p.id)}
                  className="text-[12.5px] font-medium bg-surface-2 border border-dashed border-[#6E6580] rounded-full px-[11px] py-1.5 text-text"
                >
                  {p.text}
                </button>
              ))}
            </div>
          </section>
        </div>
      </div>

      <Modal open={asking !== null} onClose={() => setAsking(null)} title="mark the task done?">
        <h2 className="m-0 mb-1 font-display text-[22px] font-extrabold">mark the task done?</h2>
        <p className="mt-0 mb-4 text-sm text-text-soft">{asking?.title}</p>
        <div className="flex gap-2">
          <Button
            onClick={() => {
              if (user && asking) void setStatus(user.uid, asking, 'done')
              setAsking(null)
            }}
          >
            yes
          </Button>
          <Button variant="ghost" onClick={() => setAsking(null)}>
            not yet
          </Button>
        </div>
      </Modal>
      <Modal open={confirmReset} onClose={() => setConfirmReset(false)} title="reset today’s count?">
        <h2 className="m-0 mb-1 font-display text-[22px] font-extrabold">start the count again?</h2>
        <p className="mt-0 mb-4 text-sm text-text-soft">your sessions stay saved. only this counter goes back to zero.</p>
        <div className="flex gap-2">
          <Button onClick={resetCount}>reset</Button>
          <Button variant="ghost" onClick={() => setConfirmReset(false)}>
            keep it
          </Button>
        </div>
      </Modal>
    </>
  )
}
