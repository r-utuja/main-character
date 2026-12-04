import { useLabels } from '../../hooks/useLabels'
import { addTask, updateTask } from '../../lib/tasks'
import { defaultPriorityId, groupByPriority } from '../../lib/tasks-core'
import { DeleteTask } from './DeleteTask'
import { nextOrder } from '../../lib/labels-core'
import type { Plan, Task, TaskStatus } from '../../types'
import { Checkbox } from '../ui/Checkbox'
import { capsCls } from '../ui/formClasses'
import { PrioritySelect } from './PrioritySelect'
import { QuickAdd } from './QuickAddTask'
import { TaskMeta } from './TaskMeta'

interface Props {
  uid: string
  all: Task[]
  visible: Task[]
  plans: Plan[]
  today: string
  onStatus: (task: Task, status: TaskStatus) => void
  onOpen: (task: Task) => void
}

/** The to-do list: quick add, then open to-dos grouped by priority. */
export function TaskList({ uid, all, visible, plans, today, onStatus, onOpen }: Props) {
  const priorities = useLabels('priority')
  const activity = useLabels('activity')
  const open = visible.filter((t) => t.status !== 'done')
  const done = visible.filter((t) => t.status === 'done').sort((a, b) => (b.doneAt ?? 0) - (a.doneAt ?? 0))
  const groups = groupByPriority(open, priorities.all)

  const row = (task: Task) => (
    <div className="group flex items-center gap-2 border-t border-[#2E2A36] py-2">
      <Checkbox checked={task.status === 'done'} label={`done: ${task.title}`} onChange={(on) => onStatus(task, on ? 'done' : 'todo')} />
      <button type="button" onClick={() => onOpen(task)} className="flex-1 min-w-0 flex flex-col items-start gap-1 bg-transparent border-0 p-0 py-1 text-left text-text">
        <span className={`text-[15px] font-semibold break-words ${task.status === 'done' ? 'line-through text-muted' : ''}`}>{task.title}</span>
        <TaskMeta task={task} today={today} label={task.labelId ? activity.byId.get(task.labelId) : undefined} planTitle={plans.find((p) => p.id === task.planId)?.title} />
      </button>
      {(task.status === 'ongoing' || task.status === 'review') && <span className="font-mono text-[11px] text-lime shrink-0">{task.status}</span>}
      {task.status !== 'done' && <PrioritySelect priorities={priorities.all} value={task.priorityId} title={task.title} onChange={(id) => updateTask(uid, task.id, { priorityId: id })} />}
      <DeleteTask task={task} className="opacity-0 group-hover:opacity-100 focus-visible:opacity-100" />
    </div>
  )

  return (
    <section className="bg-surface border-[1.5px] border-line rounded-card px-5 py-[18px] flex flex-col gap-4 max-w-[860px]">
      <QuickAdd
        placeholder="new to-do, press enter"
        onAdd={(title) => void addTask(uid, { title, order: nextOrder(all), priorityId: defaultPriorityId(priorities.all) })}
      />
      {groups.length === 0 && <p className="m-0 text-sm text-muted">your list is empty. add one thing above, or just enjoy it.</p>}
      {groups.map((g) => (
        <div key={g.priority?.id ?? 'none'} className="flex flex-col">
          <h3 className={`${capsCls} m-0 flex items-center gap-2 uppercase`}>
            <span className="w-2 h-2 rounded-full" style={{ background: g.priority?.color ?? '#4A4356' }} />
            {g.priority?.name ?? 'no priority'}
          </h3>
          {g.tasks.map((t) => (
            <div key={t.id}>{row(t)}</div>
          ))}
        </div>
      ))}
      {done.length > 0 && (
        <div className="flex flex-col gap-1 border-t border-[#2E2A36] pt-3">
          <h3 className={`${capsCls} m-0`}>DONE, FRESH</h3>
          {done.map((t) => (
            <div key={t.id}>{row(t)}</div>
          ))}
        </div>
      )}
    </section>
  )
}
