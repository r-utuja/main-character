import { useEffect, useState } from 'react'
import { deleteField, doc, onSnapshot, setDoc } from 'firebase/firestore'
import { db } from '../lib/firebase'
import { safeWrite } from '../lib/write'
import type { DayDoc, Slot } from '../types'
import { useAuth } from './useAuth'

export function emptyDay(): DayDoc {
  return { actual: {}, mvd: false, habits: {} }
}

/** Live document for one day. A missing document is simply an empty day. */
export function useDay(date: string) {
  const { user } = useAuth()
  const uid = user?.uid
  const [state, setState] = useState<{ date: string; stored: Partial<DayDoc> | null } | null>(null)

  useEffect(() => {
    if (!uid) return
    return onSnapshot(
      doc(db, 'users', uid, 'days', date),
      (snap) => {
        setState({ date, stored: snap.exists() ? (snap.data() as Partial<DayDoc>) : null })
      },
      (err) => {
        console.error(err)
        setState({ date, stored: null })
      },
    )
  }, [uid, date])

  const ready = state?.date === date
  const loading = !ready
  const day: DayDoc = { ...emptyDay(), ...(ready ? state.stored : null) }

  /** Merge any fields into the day doc (nested maps merge, arrays are replaced). */
  const patch = (data: Record<string, unknown>) => {
    if (!uid) return Promise.resolve(false)
    return writeDay(uid, date, data)
  }

  const setSlots = (entries: Record<string, Slot | null>) => (uid ? writeSlots(uid, date, entries) : Promise.resolve(false))

  return { day, loading, patch, setSlots }
}

/** Write to any day without a live listener. */
export function writeDay(uid: string, date: string, data: Record<string, unknown>) {
  return safeWrite(() => setDoc(doc(db, 'users', uid, 'days', date), data, { merge: true }))
}

/** Set (or with null, clear) tracked hours. Keys are clock hours. Each slot is replaced whole, so old fields don't linger. */
export function writeSlots(uid: string, date: string, entries: Record<string, Slot | null>) {
  const actual = Object.fromEntries(Object.entries(entries).map(([hour, slot]) => [hour, slot ?? deleteField()]))
  const mergeFields = Object.keys(entries).map((hour) => `actual.${hour}`)
  return safeWrite(() => setDoc(doc(db, 'users', uid, 'days', date), { actual }, { mergeFields }))
}
