import { useState } from 'react'
import { useAuth } from '../../hooks/useAuth'
import { shortDayLabel } from '../../lib/dates'
import { addMilestone, deleteGoal, saveGoal, setDone } from '../../lib/goals'
import { goalProgress, groupByWeek, weeksOfMonth, weekTitle } from '../../lib/goals-core'
import { periodFor, periodRange } from '../../lib/plans-core'
import type { Goal, Label, Milestone, Task } from '../../types'
import { LabelChip } from '../labels/LabelChip'
import { Bar } from '../ui/Bar'
import { Button } from '../ui/Button'
import { Checkbox } from '../ui/Checkbox'
import { capsCls, fieldCls } from '../ui/formClasses'
import { Deadline } from './Deadline'
import { EditDialog } from './EditDialog'
import { MilestoneBlock } from './MilestoneBlock'
import { TodoRow, type TodoActions } from './TodoRow'

interface Props extends TodoActions {
  goal: Goal
  milestones: Milestone[]
  tasks: Task[]
  label: Label | undefined
  today: string
  priorityId: string | undefined
}

export function GoalCard({ goal, milestones, tasks, label, today, priorityId, onStatus, onOpen }: Props) {
  const { user } = useAuth()
  const [expanded, setExpanded] = useState(false)
  const [editing, setEditing] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const weeks = weeksOfMonth(goal.month)
  const current = periodFor('week', today, 1)
  const [week, setWeek] = useState(weeks.includes(current) ? current : weeks[0])
  const [title, setTitle] = useState('')
  const mine = milestones.filter((m) => m.goalId === goal.id)
  const loose = tasks.filter((t) => t.goalId === goal.id && !mine.some((m) => m.id === t.milestoneId))
  const progress = goalProgress(goal, milestones, tasks)

  const add = () => {
    if (!user || !title.trim()) return
    void addMilestone(user.uid, { goalId: goal.id, title: title.trim(), week, deadline: periodRange('week', week, 1).end })
    setTitle('')
  }
  const remove = (deleteTodos: boolean) => {
    if (user) deleteGoal(user.uid, goal.id, milestones, tasks, deleteTodos)
    setEditing(false)
  }

  return (
    <article className="bg-surface border-[1.5px] border-line rounded-card p-4 flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        {mine.length === 0 && <Checkbox checked={goal.done} label={`done: ${goal.title}`} onChange={(on) => user && setDone(user.uid, 'goals', goal.id, on)} />}
        <button type="button" aria-expanded={expanded} onClick={() => setExpanded(!expanded)} className="flex-1 min-w-[180px] min-h-[44px] flex items-center gap-2.5 bg-transparent border-0 p-0 text-left text-text">
          <span aria-hidden className="text-muted">{expanded ? '▾' : '▸'}</span>
          <span className={`font-display text-[20px] font-extrabold tracking-[-0.02em] break-words ${progress.complete ? 'line-through text-muted' : ''}`}>{goal.title}</span>
        </button>
        {label && <LabelChip label={label} />}
        <Deadline
          title={goal.title}
          deadline={goal.deadline}
          today={today}
          complete={progress.complete}
          onMove={(deadline) => user && saveGoal(user.uid, goal.id, { title: goal.title, deadline, labelId: goal.labelId ?? '', note: goal.note ?? '' })}
          onDone={() => user && setDone(user.uid, 'goals', goal.id, true)}
        />
        <button type="button" onClick={() => setEditing(true)} className="min-h-[36px] bg-transparent border-0 p-0 text-xs font-bold text-muted">
          edit
        </button>
      </div>

      {mine.length > 0 && (
        <div className="flex items-center gap-2.5">
          <div className="flex-1">
            <Bar value={progress.ratio} color={label?.color} />
          </div>
          <span className="font-mono text-[11px] text-muted">
            {progress.done}/{progress.total} milestones
          </span>
        </div>
      )}
      {goal.note && expanded && <p className="m-0 text-sm text-text-soft whitespace-pre-wrap break-words">{goal.note}</p>}

      {expanded && (
        <div className="flex flex-col gap-3">
          {groupByWeek(mine).map((group) => (
            <div key={group.week} className="flex flex-col gap-2">
              <span className={capsCls}>{weekTitle(group.week).toUpperCase()}</span>
              {group.items.map((m) => (
                <MilestoneBlock key={m.id} goal={goal} milestone={m} tasks={tasks} today={today} priorityId={priorityId} onStatus={onStatus} onOpen={onOpen} />
              ))}
            </div>
          ))}
          {loose.length > 0 && (
            <div className="flex flex-col gap-1">
              <span className={capsCls}>NOT IN A MILESTONE</span>
              {loose.map((t) => (
                <TodoRow key={t.id} task={t} when={t.day ? shortDayLabel(t.day).toLowerCase() : ''} onStatus={onStatus} onOpen={onOpen} />
              ))}
            </div>
          )}
          <div className="flex flex-wrap gap-2">
            <input
              value={title}
              placeholder="+ milestone"
              aria-label={`new milestone for ${goal.title}`}
              onChange={(e) => setTitle(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && add()}
              className={`${fieldCls} !w-auto flex-1 min-w-[160px]`}
            />
            <select aria-label="week" value={week} onChange={(e) => setWeek(e.target.value)} className={`${fieldCls} !w-44`}>
              {weeks.map((w) => (
                <option key={w} value={w}>
                  {weekTitle(w)}
                </option>
              ))}
            </select>
            <Button onClick={add} disabled={!title.trim()}>
              add
            </Button>
          </div>
        </div>
      )}

      {editing && (
        <EditDialog
          heading="edit goal"
          full
          initial={{ title: goal.title, deadline: goal.deadline, labelId: goal.labelId ?? '', note: goal.note ?? '' }}
          onSave={(d) => user && saveGoal(user.uid, goal.id, d)}
          onClose={() => {
            setEditing(false)
            setDeleting(false)
          }}
        >
          {goal.done && (
            <Button variant="ghost" onClick={() => user && setDone(user.uid, 'goals', goal.id, false)}>
              not done yet
            </Button>
          )}
          {!deleting ? (
            <Button variant="ghost" onClick={() => setDeleting(true)}>
              delete goal
            </Button>
          ) : (
            <>
              <span className="w-full text-sm">delete this goal and its milestones. what about its to-dos?</span>
              <Button variant="ghost" onClick={() => remove(false)}>
                keep the to-dos
              </Button>
              <Button variant="ghost" onClick={() => remove(true)}>
                delete them too
              </Button>
            </>
          )}
        </EditDialog>
      )}
    </article>
  )
}
