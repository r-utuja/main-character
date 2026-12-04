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
  today: string
}

/** Label chip and deadline under a to-do title. */
export function TaskMeta({ task, label, today }: Props) {
  return (
    <span className="flex flex-wrap items-center gap-2">
      <LabelChip label={label} selected={!!label} />
      {task.deadline && task.status !== 'done' && <DeadlineText deadline={task.deadline} today={today} />}
    </span>
  )
}
