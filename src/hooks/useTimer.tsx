import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { collection, doc, getDocs, query, setDoc, updateDoc, where } from 'firebase/firestore'
import { db } from '../lib/firebase'
import { playChime } from '../lib/chime'
import { dayKey, formatTime, minutesSinceDayStart, shiftKey } from '../lib/dates'
import { saveBlock } from '../lib/entries'
import { sessionPieces } from '../lib/timeline'
import { advance, blockStart, elapsedFor, formatClock, idleTimer, isRunning, pause, remainingFor, reset, start, totalFor, wholeMinutes } from '../lib/timer'
import { safeWrite } from '../lib/write'
import type { ActiveTimer, Entry, TimerMode, UserDoc } from '../types'
import { useAuth } from './useAuth'
import { useUserDoc } from './useUserDoc'

const STORAGE_KEY = 'mc.timer'

function readLocal(): ActiveTimer | undefined {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? (JSON.parse(raw) as ActiveTimer) : undefined
  } catch {
    return undefined
  }
}

function writeLocal(t: ActiveTimer) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(t))
  } catch {
    /* storage can be blocked; Firestore still has it */
  }
}

interface TimerApi {
  timer: ActiveTimer
  running: boolean
  /** ms left, computed from the clock at the moment of calling. */
  remaining: () => number
  toggle: () => void
  doReset: () => void
  skip: () => void
  setMode: (mode: TimerMode) => void
  setTask: (task: { id?: string; title?: string; labelId?: string }) => void
  setLabel: (labelId: string) => void
  /** End a focus session now, keep the real minutes, start the break. */
  finishEarly: () => void
}

const TimerContext = createContext<TimerApi | null>(null)

/** A finished focus session: save it and put its real minutes on the timeline, trimmed around what is there. */
async function saveFocusSession(uid: string, t: ActiveTimer, endMs: number, workedMs: number, early: boolean, settings: UserDoc) {
  const dsh = settings.dayStartHour
  const startMs = blockStart(t.startedAt, endMs, workedMs)
  const labelId = t.labelId ?? t.cat
  const actualMin = wholeMinutes(workedMs)
  const ref = doc(collection(db, 'users', uid, 'sessions'))
  void safeWrite(
    () =>
      setDoc(ref, {
        date: dayKey(new Date(endMs), dsh),
        start: startMs,
        end: endMs,
        minutes: actualMin,
        actualMin,
        plannedMin: wholeMinutes(totalFor(t, settings.pomodoro)),
        finishedEarly: early,
        taskTitle: t.taskTitle || 'focus session',
        ...(labelId ? { labelId } : {}),
        ...(t.taskId ? { taskId: t.taskId } : {}),
      }),
    "couldn't save that session.",
  )
  const date = dayKey(new Date(startMs), dsh)
  const from = minutesSinceDayStart(formatTime(new Date(startMs)), dsh)
  const range = { start: from, end: from + wholeMinutes(endMs - startMs) }
  const snap = await getDocs(query(collection(db, 'users', uid, 'entries'), where('date', '>=', date), where('date', '<=', shiftKey(date, 1))))
  const taken = snap.docs.map((d) => d.data() as Omit<Entry, 'id'>)
  const pieces = sessionPieces(date, range, taken, dsh)
  if (pieces.length > 0) saveBlock(uid, pieces, { labelId: labelId ?? null, note: t.taskTitle, source: 'pomodoro', sessionId: ref.id }, dsh)
}

export function TimerProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const { settings } = useUserDoc()
  const pomo = settings.pomodoro
  // `local` wins when set (fast, survives refresh offline); otherwise the value saved in Firestore.
  const [local, setLocal] = useState<ActiveTimer | undefined>(readLocal)
  const timer: ActiveTimer = local ?? settings.activeTimer ?? idleTimer()
  const handled = useRef<number | null>(null)
  const uid = user?.uid

  const commit = (next: ActiveTimer) => {
    // Firestore rejects undefined fields
    const clean = JSON.parse(JSON.stringify(next)) as ActiveTimer
    setLocal(clean)
    writeLocal(clean)
    if (uid) void safeWrite(() => updateDoc(doc(db, 'users', uid), { activeTimer: clean }))
  }

  // Finish the timer when endsAt passes: on time, after a refresh, or after the laptop slept.
  useEffect(() => {
    const endsAt = timer.endsAt
    if (typeof endsAt !== 'number' || !uid) return
    const finish = () => {
      if (Date.now() < endsAt || handled.current === endsAt) return
      handled.current = endsAt
      const onTime = Date.now() - endsAt < 60000
      if (onTime && pomo.sound) playChime(pomo.volume)
      const next = advance(timer, pomo)
      if (timer.mode === 'focus') {
        void safeWrite(() => saveFocusSession(uid, timer, endsAt, totalFor(timer, pomo), false, settings), "couldn't save that session.")
        commit(onTime && pomo.autoStartBreaks ? start(next, Date.now(), pomo) : next)
      } else commit(next)
    }
    const id = setTimeout(finish, Math.max(0, endsAt - Date.now()))
    const onWake = () => finish()
    document.addEventListener('visibilitychange', onWake)
    window.addEventListener('focus', onWake)
    return () => {
      clearTimeout(id)
      document.removeEventListener('visibilitychange', onWake)
      window.removeEventListener('focus', onWake)
    }
    // commit/settings change identity every render; the timer itself is the trigger
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timer.endsAt, timer.mode, uid])

  // Tab title shows the countdown while running.
  useEffect(() => {
    const endsAt = timer.endsAt
    if (typeof endsAt !== 'number' || !pomo.tabTitle) return
    const original = document.title
    const tick = () => {
      document.title = `${formatClock(endsAt - Date.now())} · ${timer.mode === 'focus' ? 'focus' : 'break'} · mc.`
    }
    tick()
    const id = setInterval(tick, 1000)
    return () => {
      clearInterval(id)
      document.title = original
    }
  }, [timer.endsAt, timer.mode, pomo.tabTitle])

  const api: TimerApi = {
    timer,
    running: isRunning(timer),
    remaining: () => remainingFor(timer, Date.now(), pomo),
    toggle: () => commit(isRunning(timer) ? pause(timer, Date.now()) : start(timer, Date.now(), pomo)),
    doReset: () => commit(reset(timer)),
    skip: () => commit(advance(timer, pomo)),
    setMode: (mode) => commit({ ...reset(timer), mode }),
    setTask: (task) => commit({ ...timer, taskId: task.id, taskTitle: task.title, labelId: task.labelId, cat: undefined }),
    setLabel: (labelId) => commit({ ...timer, labelId, cat: undefined }),
    finishEarly: () => {
      if (!uid || timer.mode !== 'focus') return
      const now = Date.now()
      const worked = elapsedFor(timer, now, pomo)
      handled.current = timer.endsAt ?? null
      void safeWrite(() => saveFocusSession(uid, timer, now, worked, true, settings), "couldn't save that session.")
      commit(start(advance(timer, pomo), now, pomo))
    },
  }

  return <TimerContext.Provider value={api}>{children}</TimerContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useTimer(): TimerApi {
  const ctx = useContext(TimerContext)
  if (!ctx) throw new Error('useTimer must be used inside TimerProvider')
  return ctx
}
