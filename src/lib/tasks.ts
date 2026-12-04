// Firestore writes for to-dos.
import { collection, deleteDoc, deleteField, doc, setDoc, updateDoc, writeBatch } from 'firebase/firestore'
import { db } from './firebase'
import { safeWrite } from './write'
import type { Task, TaskStatus } from '../types'

const taskRef = (uid: string, id: string) => doc(db, 'users', uid, 'tasks', id)

export function addTask(uid: string, data: Pick<Task, 'title' | 'order'> & Partial<Pick<Task, 'labelId' | 'priorityId' | 'planId' | 'deadline' | 'note'>>) {
  const task: Omit<Task, 'id'> = { status: 'todo', createdAt: Date.now(), archived: false, ...data }
  return safeWrite(() => setDoc(doc(collection(db, 'users', uid, 'tasks')), task))
}

function statusFields(task: Pick<Task, 'startedAt'>, status: TaskStatus) {
  return {
    status,
    archived: false,
    doneAt: status === 'done' ? Date.now() : deleteField(),
    ...(status === 'ongoing' && !task.startedAt ? { startedAt: Date.now() } : {}),
  }
}

export function setStatus(uid: string, task: Task, status: TaskStatus) {
  if (task.status === status) return
  void safeWrite(() => updateDoc(taskRef(uid, task.id), statusFields(task, status)))
}

export type TaskDraft = Pick<Task, 'title' | 'status'> & { labelId: string; priorityId: string; deadline: string; planId: string; note: string }

/** Save every field from the side panel. Empty optional fields are removed. */
export function saveTask(uid: string, task: Task, d: TaskDraft) {
  void safeWrite(() =>
    updateDoc(taskRef(uid, task.id), {
      title: d.title.trim(),
      labelId: d.labelId || deleteField(),
      priorityId: d.priorityId || deleteField(),
      deadline: d.deadline || deleteField(),
      planId: d.planId || deleteField(),
      note: d.note.trim() || deleteField(),
      ...(d.status !== task.status ? statusFields(task, d.status) : {}),
    }),
  )
}

export function updateTask(uid: string, id: string, data: Partial<Task>) {
  void safeWrite(() => updateDoc(taskRef(uid, id), data))
}

export function deleteTask(uid: string, id: string) {
  void safeWrite(() => deleteDoc(taskRef(uid, id)))
}

export function saveTaskOrders(uid: string, orders: { id: string; order: number }[]) {
  void safeWrite(async () => {
    const batch = writeBatch(db)
    for (const { id, order } of orders) batch.update(taskRef(uid, id), { order })
    await batch.commit()
  })
}

export function archiveTasks(uid: string, ids: string[]) {
  void safeWrite(async () => {
    const batch = writeBatch(db)
    for (const id of ids.slice(0, 400)) batch.update(taskRef(uid, id), { archived: true })
    await batch.commit()
  })
}
