import { useState } from 'react'
import { useAuth } from '../../hooks/useAuth'
import { saveTask, type TaskDraft } from '../../lib/tasks'
import { DeleteTask } from './DeleteTask'
import { STATUSES } from '../../lib/tasks-core'
import type { Task, TaskStatus } from '../../types'
import { LabelPicker } from '../labels/LabelPicker'
import { Button } from '../ui/Button'
import { SidePanel } from '../ui/SidePanel'
import { capsCls, fieldCls } from '../ui/formClasses'

/** Edit every field of a to-do, or delete it. */
export function TaskPanel({ task, onClose }: { task: Task; onClose: () => void }) {
  const { user } = useAuth()
  const [d, setD] = useState<TaskDraft>({
    title: task.title,
    status: task.status,
    labelId: task.labelId ?? '',
    priorityId: task.priorityId ?? '',
    deadline: task.deadline ?? '',
    note: task.note ?? '',
  })
  const set = <K extends keyof TaskDraft>(key: K, value: TaskDraft[K]) => setD((prev) => ({ ...prev, [key]: value }))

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
      <label className="flex flex-col gap-1.5">
        <span className={capsCls}>DEADLINE</span>
        <input type="date" value={d.deadline} onChange={(e) => set('deadline', e.target.value)} className={fieldCls} />
      </label>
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
        <span className="ml-auto">
          <DeleteTask task={task} onDeleted={onClose} />
        </span>
      </div>
    </SidePanel>
  )
}
