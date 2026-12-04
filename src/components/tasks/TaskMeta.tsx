import { deadlineInfo } from '../../lib/deadline'
import type { Label, Task } from '../../types'
import { LabelChip } from '../labels/LabelChip'

export function DeadlineText({ deadline, today }: { deadline: string; today: string }) {
  const info = deadlineInfo(deadline, today)
  return <span className={`font-mono text-[11px] ${info.passed ? 'text-passed font-semibold' : 'text-muted'}`}>{info.text}</span>
}

interface Props {
  task: Task
  label: Label | undefined
  planTitle?: string
  today: string
}

/** Label chip, deadline and plan name under a to-do title. */
export function TaskMeta({ task, label, planTitle, today }: Props) {
  if (!label && !task.deadline && !planTitle) return null
  return (
    <span className="flex flex-wrap items-center gap-2">
      {label && <LabelChip label={label} />}
      {task.deadline && task.status !== 'done' && <DeadlineText deadline={task.deadline} today={today} />}
      {planTitle && <span className="text-[11.5px] text-muted">↳ {planTitle}</span>}
    </span>
  )
}
