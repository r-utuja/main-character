// Firestore writes for labels and rituals.
import { collection, deleteDoc, doc, getDocsFromServer, setDoc, updateDoc, writeBatch } from 'firebase/firestore'
import { db } from './firebase'
import { ritualIsUsed, usedLabelIds, type UsageData } from './usage'
import { safeWrite } from './write'
import type { DayDoc, Label, Ritual } from '../types'

type Editable = 'labels' | 'rituals'

/** Add a label and return its id straight away (offline writes only resolve later). */
export function addLabel(uid: string, data: Omit<Label, 'id'>): string {
  const ref = doc(collection(db, 'users', uid, 'labels'))
  void safeWrite(() => setDoc(ref, data))
  return ref.id
}

export function addRitual(uid: string, data: Omit<Ritual, 'id'>) {
  void safeWrite(() => setDoc(doc(collection(db, 'users', uid, 'rituals')), data))
}

export function updateItem(uid: string, name: Editable, id: string, data: Partial<Label> | Partial<Ritual>) {
  void safeWrite(() => updateDoc(doc(db, 'users', uid, name, id), data))
}

export function saveOrder(uid: string, name: Editable, ids: string[]) {
  void safeWrite(async () => {
    const batch = writeBatch(db)
    ids.forEach((id, order) => batch.update(doc(db, 'users', uid, name, id), { order }))
    await batch.commit()
  })
}

async function readAll<T>(uid: string, name: string): Promise<T[]> {
  return (await getDocsFromServer(collection(db, 'users', uid, name))).docs.map((d) => d.data() as T)
}

async function labelInUse(uid: string, id: string): Promise<boolean> {
  const names = ['days', 'tasks', 'plans', 'sessions', 'expenses', 'tickets'] as const
  const lists = await Promise.all(names.map((n) => readAll(uid, n)))
  const data = Object.fromEntries(names.map((n, i) => [n, lists[i]])) as UsageData
  return usedLabelIds(data).has(id)
}

/** Delete if nothing refers to it, otherwise archive. If we can't check (offline), archive: that loses nothing. */
async function remove(uid: string, name: Editable, id: string, inUse: () => Promise<boolean>): Promise<'deleted' | 'archived'> {
  let used = true
  try {
    used = await inUse()
  } catch (err) {
    console.error(err)
  }
  const ref = doc(db, 'users', uid, name, id)
  void safeWrite(() => (used ? updateDoc(ref, { archived: true }) : deleteDoc(ref)))
  return used ? 'archived' : 'deleted'
}

export function removeLabel(uid: string, id: string) {
  return remove(uid, 'labels', id, () => labelInUse(uid, id))
}

export function removeRitual(uid: string, id: string) {
  return remove(uid, 'rituals', id, async () => ritualIsUsed(id, await readAll<DayDoc>(uid, 'days')))
}
