import { useState } from 'react'
import { useAuth } from '../../hooks/useAuth'
import { useCollection } from '../../hooks/useCollection'
import { deleteTask, saveTask, type TaskDraft } from '../../lib/tasks'
import { STATUSES } from '../../lib/tasks-core'
import type { Plan, Task, TaskStatus } from '../../types'
import { LabelPicker } from '../labels/LabelPicker'
import { Button } from '../ui/Button'
import { SidePanel } from '../ui/SidePanel'
import { capsCls, fieldCls } from '../ui/formClasses'

/** Edit every field of a to-do, or delete it. */
export function TaskPanel({ task, onClose }: { task: Task; onClose: () => void }) {
  const { user } = useAuth()
  const { items: plans } = useCollection<Omit<Plan, 'id'>>('plans')
  const [sure, setSure] = useState(false)
  const [d, setD] = useState<TaskDraft>({
    title: task.title,
    status: task.status,
    labelId: task.labelId ?? '',
    priorityId: task.priorityId ?? '',
    deadline: task.deadline ?? '',
    planId: task.planId ?? '',
    note: task.note ?? '',
  })
  const set = <K extends keyof TaskDraft>(key: K, value: TaskDraft[K]) => setD((prev) => ({ ...prev, [key]: value }))
  const pickable = plans.filter((p) => (!p.dropped && !p.done) || p.id === d.planId)

  return (
    <SidePanel
      title="to-do"
      onClose={onClose}
      onSubmit={() => {
        if (!user || !d.title.trim()) return
        saveTask(user.uid, task, d)
        onClose()
      }}
    >
      <label className="flex flex-col gap-1.5">
        <span className={capsCls}>TITLE</span>
        <input autoFocus value={d.title} onChange={(e) => set('title', e.target.value)} className={fieldCls} />
      </label>
      <label className="flex flex-col gap-1.5">
        <span className={capsCls}>WHERE IT IS</span>
        <select value={d.status} onChange={(e) => set('status', e.target.value as TaskStatus)} className={fieldCls}>
          {STATUSES.map((s) => (
            <option key={s.value} value={s.value}>
              {s.name}
            </option>
          ))}
        </select>
      </label>
      <div className="flex flex-col gap-1.5">
        <span className={capsCls}>PRIORITY</span>
        <LabelPicker kind="priority" value={d.priorityId} onChange={(id) => set('priorityId', id)} clearable />
      </div>
      <div className="flex flex-col gap-1.5">
        <span className={capsCls}>LABEL</span>
        <LabelPicker kind="activity" value={d.labelId} onChange={(id) => set('labelId', id)} clearable />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <label className="flex flex-col gap-1.5">
          <span className={capsCls}>DEADLINE</span>
          <input type="date" value={d.deadline} onChange={(e) => set('deadline', e.target.value)} className={fieldCls} />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className={capsCls}>PLAN</span>
          <select value={d.planId} onChange={(e) => set('planId', e.target.value)} className={fieldCls}>
            <option value="">none</option>
            {pickable.map((p) => (
              <option key={p.id} value={p.id}>
                {p.title}
              </option>
            ))}
          </select>
        </label>
      </div>
      <label className="flex flex-col gap-1.5">
        <span className={capsCls}>NOTE</span>
        <textarea rows={4} value={d.note} onChange={(e) => set('note', e.target.value)} className={`${fieldCls} py-2.5`} />
      </label>
      <div className="flex flex-wrap gap-2 mt-2">
        <Button type="submit" disabled={!d.title.trim()}>
          save
        </Button>
        <Button variant="ghost" onClick={onClose}>
          cancel
        </Button>
        <Button
          variant="ghost"
          className="ml-auto"
          onClick={() => {
            if (!sure) return setSure(true)
            if (user) deleteTask(user.uid, task.id)
            onClose()
          }}
        >
          {sure ? 'really delete?' : 'delete'}
        </Button>
      </div>
    </SidePanel>
  )
}
