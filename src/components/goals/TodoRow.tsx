import type { Task, TaskStatus } from '../../types'
import { DeleteTask } from '../tasks/DeleteTask'
import { Checkbox } from '../ui/Checkbox'

export interface TodoActions {
  onStatus: (task: Task, status: TaskStatus) => void
  onOpen: (task: Task) => void
}

/** One to-do inside a goal: tick it, open it to edit, or delete it. */
export function TodoRow({ task, when, onStatus, onOpen }: TodoActions & { task: Task; when: string }) {
  return (
    <div className="group flex items-center gap-1">
      <Checkbox checked={task.status === 'done'} label={`done: ${task.title}`} onChange={(on) => onStatus(task, on ? 'done' : 'todo')} />
      <button type="button" onClick={() => onOpen(task)} className={`flex-1 min-w-0 min-h-[36px] text-left bg-transparent border-0 p-0 text-sm break-words ${task.status === 'done' ? 'line-through text-muted' : 'text-text'}`}>
        {task.title}
      </button>
      <span className="font-mono text-[11px] text-muted shrink-0">{when}</span>
      <DeleteTask task={task} className="opacity-0 group-hover:opacity-100 focus-visible:opacity-100" />
    </div>
  )
}
