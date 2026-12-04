import { useState } from 'react'
import { useAuth } from '../../hooks/useAuth'
import { useUserDoc } from '../../hooks/useUserDoc'
import { dropPlan, moveDeadline, setPlanDone } from '../../lib/plans'
import { planProgress } from '../../lib/plans-core'
import { addTask } from '../../lib/tasks'
import { deadlineInfo } from '../../lib/deadline'
import type { Label, Plan, Task, TaskStatus } from '../../types'
import { LabelChip } from '../labels/LabelChip'
import { QuickAdd } from '../tasks/QuickAddTask'
import { DeadlineText } from '../tasks/TaskMeta'
import { Bar } from '../ui/Bar'
import { Button } from '../ui/Button'
import { Checkbox } from '../ui/Checkbox'
import { fieldCls } from '../ui/formClasses'

interface Props {
  plan: Plan
  tasks: Task[]
  label: Label | undefined
  today: string
  priorityId: string | undefined
  onTaskStatus: (task: Task, status: TaskStatus) => void
  onOpenTask: (task: Task) => void
  onOpen: () => void
}

export function PlanCard({ plan, tasks, label, today, priorityId, onTaskStatus, onOpenTask, onOpen }: Props) {
  const { user } = useAuth()
  const { settings } = useUserDoc()
  const [expanded, setExpanded] = useState(false)
  const [moving, setMoving] = useState(false)
  const mine = tasks.filter((t) => t.planId === plan.id).sort((a, b) => a.order - b.order)
  const progress = planProgress(plan, tasks)
  const passed = !progress.complete && deadlineInfo(plan.deadline, today).passed

  return (
    <article className="bg-surface border-[1.5px] border-line rounded-card p-4 flex flex-col gap-2.5">
      <div className="flex items-start gap-1">
        {progress.total === 0 && <Checkbox checked={plan.done} label={`done: ${plan.title}`} onChange={(on) => user && setPlanDone(user.uid, plan.id, on)} />}
        <button type="button" onClick={onOpen} className="flex-1 min-w-0 min-h-[44px] flex flex-col items-start justify-center gap-1.5 bg-transparent border-0 p-0 text-left text-text">
          <span className={`text-[15px] font-bold break-words ${progress.complete ? 'line-through text-muted' : ''}`}>{plan.title}</span>
          <span className="flex flex-wrap items-center gap-2">
            {label && <LabelChip label={label} />}
            {progress.complete ? <span className="font-mono text-[11px] text-lime">done</span> : <DeadlineText deadline={plan.deadline} today={today} />}
          </span>
        </button>
      </div>

      {progress.total > 0 && (
        <div className="flex items-center gap-2.5">
          <div className="flex-1">
            <Bar value={progress.ratio} color={label?.color} />
          </div>
          <span className="font-mono text-[11px] text-muted">
            {progress.done}/{progress.total}
          </span>
        </div>
      )}

      {passed &&
        (moving ? (
          <input
            type="date"
            autoFocus
            min={today}
            aria-label={`new deadline for ${plan.title}`}
            className={fieldCls}
            onBlur={() => setMoving(false)}
            onChange={(e) => {
              if (!user || e.target.value < today) return
              moveDeadline(user.uid, plan, e.target.value, settings.weekStartsOn)
              setMoving(false)
            }}
          />
        ) : (
          <div className="flex flex-wrap gap-2">
            <Button variant="ghost" onClick={() => setMoving(true)}>
              move deadline
            </Button>
            <Button variant="ghost" onClick={() => user && dropPlan(user.uid, plan.id)}>
              drop
            </Button>
          </div>
        ))}

      <button type="button" aria-expanded={expanded} onClick={() => setExpanded(!expanded)} className="self-start min-h-[36px] bg-transparent border-0 p-0 text-xs font-bold text-lime">
        {expanded ? 'hide to-dos' : mine.length > 0 ? `to-dos (${mine.length})` : '+ add to-dos'}
      </button>
      {expanded && (
        <div className="flex flex-col gap-1">
          {mine.map((t) => (
            <div key={t.id} className="flex items-center gap-1">
              <Checkbox checked={t.status === 'done'} label={`done: ${t.title}`} onChange={(on) => onTaskStatus(t, on ? 'done' : 'todo')} />
              <button type="button" onClick={() => onOpenTask(t)} className={`flex-1 min-w-0 min-h-[36px] text-left bg-transparent border-0 p-0 text-sm break-words ${t.status === 'done' ? 'line-through text-muted' : 'text-text'}`}>
                {t.title}
              </button>
            </div>
          ))}
          <QuickAdd
            placeholder="a to-do for this"
            onAdd={(title) => user && void addTask(user.uid, { title, order: Date.now(), planId: plan.id, labelId: plan.labelId, priorityId })}
          />
        </div>
      )}
    </article>
  )
}
