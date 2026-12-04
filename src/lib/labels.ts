// Firestore writes for labels and rituals.
import { collection, deleteDoc, deleteField, doc, getDocFromServer, getDocsFromServer, query, setDoc, updateDoc, where, writeBatch, type DocumentReference } from 'firebase/firestore'
import { db } from './firebase'
import { safeWrite } from './write'
import type { Label, LabelKind, Ritual, UserDoc } from '../types'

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

export function deleteRitual(uid: string, id: string) {
  void safeWrite(() => deleteDoc(doc(db, 'users', uid, 'rituals', id)))
}

/** Where each kind of label is referenced. */
const USES: Record<LabelKind, { name: string; field: string }[]> = {
  activity: ['tasks', 'goals', 'entries', 'sessions'].map((name) => ({ name, field: 'labelId' })),
  money: [{ name: 'expenses', field: 'labelId' }],
  priority: [{ name: 'tasks', field: 'priorityId' }],
}

export interface LabelRef {
  ref: DocumentReference
  field: string
}

/** Every item carrying this label. Reads from the server, so it needs a connection. */
export async function findLabelUses(uid: string, label: Pick<Label, 'id' | 'kind'>): Promise<LabelRef[]> {
  const found = await Promise.all(
    USES[label.kind].map(async ({ name, field }) => {
      const snap = await getDocsFromServer(query(collection(db, 'users', uid, name), where(field, '==', label.id)))
      return snap.docs.map((d) => ({ ref: d.ref, field }))
    }),
  )
  return found.flat()
}

/** Move every item to `moveTo` (or leave it unlabelled), then delete the label for good. */
export function deleteLabel(uid: string, label: Pick<Label, 'id' | 'kind'>, uses: LabelRef[], moveTo: string) {
  return safeWrite(async () => {
    for (let i = 0; i < uses.length; i += 400) {
      const batch = writeBatch(db)
      for (const { ref, field } of uses.slice(i, i + 400)) batch.update(ref, { [field]: moveTo || (ref.path.includes('/entries/') ? null : deleteField()) })
      await batch.commit()
    }
    if (label.kind === 'activity') {
      const userRef = doc(db, 'users', uid)
      const timer = ((await getDocFromServer(userRef)).data() as Partial<UserDoc> | undefined)?.activeTimer
      if (timer?.labelId === label.id) await updateDoc(userRef, { 'activeTimer.labelId': moveTo || deleteField() })
    }
    await deleteDoc(doc(db, 'users', uid, 'labels', label.id))
  })
}
