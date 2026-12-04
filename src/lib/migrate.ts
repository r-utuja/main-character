// One-time, idempotent v1 -> v2 migration. Old fields and collections are left in place.
import { collection, doc, getDoc, getDocFromServer, getDocsFromServer, writeBatch, type DocumentData } from 'firebase/firestore'
import { dayKey } from './dates'
import { db } from './firebase'
import { actualLabelPatch, big3ToTasks, expenseLabelPatch, habitToRitual, seedLabels, sessionLabelPatch, ticketToTask } from './migration'
import { STARTER_RITUALS } from './rituals-core'
import { toast } from './toast'
import type { DayDoc, Expense, Habit, MigrationStep, Session, Ticket, UserDoc } from '../types'

const ALL_STEPS: MigrationStep[] = ['base', 'tasks', 'time', 'money']

/**
 * A step is switched on in the same release that moves the app over to the new data,
 * so nothing written by an old screen in between gets left behind.
 */
const READY_STEPS: MigrationStep[] = ['base', 'tasks']

interface Write {
  path: [string, string]
  data: DocumentData
}

async function readAll<T>(uid: string, name: string): Promise<(T & { id: string })[]> {
  const snap = await getDocsFromServer(collection(db, 'users', uid, name))
  return snap.docs.map((d) => ({ ...(d.data() as T), id: d.id }))
}

/** New documents only: anything already there is never overwritten. */
async function missing(uid: string, name: string, items: { id: string }[]): Promise<Write[]> {
  const existing = new Set((await readAll(uid, name)).map((d) => d.id))
  return items.filter((i) => !existing.has(i.id)).map(({ id, ...data }) => ({ path: [name, id], data }))
}

const steps: Record<MigrationStep, (uid: string, user: Partial<UserDoc>) => Promise<Write[]>> = {
  async base(uid, user) {
    const habits = await readAll<Habit>(uid, 'habits')
    const isV1 = habits.length > 0
    return [
      ...(await missing(uid, 'labels', seedLabels(isV1 ? user.weeklyBudgetHours : {}))),
      ...(await missing(uid, 'rituals', isV1 ? habits.map(habitToRitual) : STARTER_RITUALS)),
    ]
  },
  async tasks(uid, user) {
    const now = Date.now()
    const tickets = (await readAll<Ticket>(uid, 'tickets')).sort((a, b) => a.createdAt - b.createdAt)
    const today = dayKey(new Date(now), user.dayStartHour ?? 0)
    const day = (await getDocFromServer(doc(db, 'users', uid, 'days', today))).data() as Partial<DayDoc> | undefined
    return missing(uid, 'tasks', [
      ...tickets.map((t, i) => ticketToTask(t, i, now)),
      ...big3ToTasks(day, new Set(tickets.map((t) => t.id)), tickets.length, now),
    ])
  },
  async time(uid) {
    const writes: Write[] = []
    for (const day of await readAll<DayDoc>(uid, 'days')) {
      const data = actualLabelPatch(day)
      if (data) writes.push({ path: ['days', day.id], data })
    }
    for (const session of await readAll<Session>(uid, 'sessions')) {
      const data = sessionLabelPatch(session)
      if (data) writes.push({ path: ['sessions', session.id], data })
    }
    return writes
  },
  async money(uid) {
    const writes: Write[] = []
    for (const expense of await readAll<Expense>(uid, 'expenses')) {
      const data = expenseLabelPatch(expense)
      if (data) writes.push({ path: ['expenses', expense.id], data })
    }
    return writes
  },
}

/** Writes in chunks (a batch holds at most 500). The caller marks the step done only after all of them. */
async function commit(uid: string, writes: Write[]) {
  for (let i = 0; i < writes.length; i += 400) {
    const batch = writeBatch(db)
    for (const { path, data } of writes.slice(i, i + 400)) batch.set(doc(db, 'users', uid, ...path), data, { merge: true })
    await batch.commit()
  }
}

async function migrate(uid: string) {
  const userRef = doc(db, 'users', uid)
  const cached = (await getDoc(userRef)).data() as Partial<UserDoc> | undefined
  if ((cached?.schemaVersion ?? 1) >= 2 || READY_STEPS.every((s) => cached?.migrated?.[s])) return

  // Read from the server so a half-filled offline cache is never mistaken for the whole of your data.
  const user = ((await getDocFromServer(userRef)).data() ?? {}) as Partial<UserDoc>
  const done = { ...user.migrated }
  for (const step of READY_STEPS) {
    if (done[step]) continue
    await commit(uid, await steps[step](uid, user))
    done[step] = true
    const finished = ALL_STEPS.every((s) => done[s])
    const batch = writeBatch(db)
    batch.set(userRef, { migrated: { [step]: true }, ...(finished ? { schemaVersion: 2 } : {}) }, { merge: true })
    await batch.commit()
    // brand new accounts have nothing to be "moved" from
    if (finished && (await readAll(uid, 'habits')).length > 0) toast('moved you to v2', true)
  }
}

let running: Promise<void> | null = null

export function runMigration(uid: string): Promise<void> {
  running ??= migrate(uid).finally(() => {
    running = null
  })
  return running
}
