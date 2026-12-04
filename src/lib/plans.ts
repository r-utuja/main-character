// Firestore writes for plans.
import { collection, deleteDoc, deleteField, doc, setDoc, updateDoc } from 'firebase/firestore'
import { db } from './firebase'
import { periodFor } from './plans-core'
import { safeWrite } from './write'
import type { Horizon, Plan } from '../types'

const planRef = (uid: string, id: string) => doc(db, 'users', uid, 'plans', id)

export function addPlan(uid: string, data: Pick<Plan, 'title' | 'horizon' | 'period' | 'deadline'> & Partial<Pick<Plan, 'labelId' | 'note'>>) {
  const plan: Omit<Plan, 'id'> = { done: false, createdAt: Date.now(), ...data }
  return safeWrite(() => setDoc(doc(collection(db, 'users', uid, 'plans')), plan))
}

export function setPlanDone(uid: string, id: string, done: boolean) {
  void safeWrite(() => updateDoc(planRef(uid, id), { done, doneAt: done ? Date.now() : deleteField() }))
}

/** Moving a deadline also moves the plan into the period that holds it. */
export function moveDeadline(uid: string, plan: Plan, deadline: string, weekStartsOn: 0 | 1) {
  void safeWrite(() => updateDoc(planRef(uid, plan.id), { deadline, period: periodFor(plan.horizon, deadline, weekStartsOn) }))
}

/** Hides the plan. Nothing is deleted and its to-dos stay. */
export function dropPlan(uid: string, id: string) {
  void safeWrite(() => updateDoc(planRef(uid, id), { dropped: true }))
}

export interface PlanDraft {
  title: string
  horizon: Horizon
  deadline: string
  labelId: string
  note: string
}

export function savePlan(uid: string, id: string, d: PlanDraft, weekStartsOn: 0 | 1) {
  void safeWrite(() =>
    updateDoc(planRef(uid, id), {
      title: d.title.trim(),
      horizon: d.horizon,
      deadline: d.deadline,
      period: periodFor(d.horizon, d.deadline, weekStartsOn),
      labelId: d.labelId || deleteField(),
      note: d.note.trim() || deleteField(),
    }),
  )
}

export function deletePlan(uid: string, id: string) {
  void safeWrite(() => deleteDoc(planRef(uid, id)))
}
