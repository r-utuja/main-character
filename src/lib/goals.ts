// Firestore writes for goals and milestones.
import { collection, deleteField, doc, setDoc, updateDoc, writeBatch } from 'firebase/firestore'
import { db } from './firebase'
import { periodFor } from './plans-core'
import { safeWrite } from './write'
import type { Goal, Milestone, Task } from '../types'

const ref = (uid: string, name: 'goals' | 'milestones' | 'tasks', id: string) => doc(db, 'users', uid, name, id)

export function addGoal(uid: string, data: Pick<Goal, 'title' | 'month' | 'deadline'>) {
  const goal: Omit<Goal, 'id'> = { done: false, createdAt: Date.now(), ...data }
  return safeWrite(() => setDoc(doc(collection(db, 'users', uid, 'goals')), goal))
}

export function addMilestone(uid: string, data: Pick<Milestone, 'goalId' | 'title' | 'week' | 'deadline'>) {
  const milestone: Omit<Milestone, 'id'> = { done: false, createdAt: Date.now(), ...data }
  return safeWrite(() => setDoc(doc(collection(db, 'users', uid, 'milestones')), milestone))
}

export function setDone(uid: string, name: 'goals' | 'milestones', id: string, done: boolean) {
  void safeWrite(() => updateDoc(ref(uid, name, id), { done, doneAt: done ? Date.now() : deleteField() }))
}

/** A goal follows its deadline into another month. */
export function saveGoal(uid: string, id: string, d: { title: string; deadline: string; labelId: string; note: string }) {
  void safeWrite(() =>
    updateDoc(ref(uid, 'goals', id), {
      title: d.title.trim(),
      deadline: d.deadline,
      month: d.deadline.slice(0, 7),
      labelId: d.labelId || deleteField(),
      note: d.note.trim() || deleteField(),
    }),
  )
}

export function saveMilestone(uid: string, id: string, d: { title: string; deadline: string }) {
  void safeWrite(() => updateDoc(ref(uid, 'milestones', id), { title: d.title.trim(), deadline: d.deadline, week: periodFor('week', d.deadline, 1) }))
}

/** Removes the goal and its milestones. The to-dos are deleted too, or stay as ordinary to-dos. */
export function deleteGoal(uid: string, goalId: string, milestones: Milestone[], tasks: Task[], deleteTodos: boolean) {
  void safeWrite(async () => {
    const batch = writeBatch(db)
    for (const t of tasks.filter((x) => x.goalId === goalId).slice(0, 400)) {
      if (deleteTodos) batch.delete(ref(uid, 'tasks', t.id))
      else batch.update(ref(uid, 'tasks', t.id), { goalId: deleteField(), milestoneId: deleteField() })
    }
    for (const m of milestones.filter((x) => x.goalId === goalId)) batch.delete(ref(uid, 'milestones', m.id))
    batch.delete(ref(uid, 'goals', goalId))
    await batch.commit()
  })
}

/** Its to-dos stay under the goal. */
export function deleteMilestone(uid: string, id: string, tasks: Task[]) {
  void safeWrite(async () => {
    const batch = writeBatch(db)
    for (const t of tasks.filter((x) => x.milestoneId === id).slice(0, 400)) batch.update(ref(uid, 'tasks', t.id), { milestoneId: deleteField() })
    batch.delete(ref(uid, 'milestones', id))
    await batch.commit()
  })
}
