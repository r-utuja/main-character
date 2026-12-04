import { useState } from 'react'
import { useAuth } from '../../hooks/useAuth'
import { shortDayLabel } from '../../lib/dates'
import { deleteMilestone, saveMilestone, setDone } from '../../lib/goals'
import { milestoneProgress } from '../../lib/goals-core'
import { periodRange } from '../../lib/plans-core'
import { addTask } from '../../lib/tasks'
import type { Goal, Milestone, Task } from '../../types'
import { Button } from '../ui/Button'
import { Checkbox } from '../ui/Checkbox'
import { fieldCls } from '../ui/formClasses'
import { Deadline } from './Deadline'
import { EditDialog } from './EditDialog'
import { TodoRow, type TodoActions } from './TodoRow'

interface Props extends TodoActions {
  goal: Goal
  milestone: Milestone
  tasks: Task[]
  today: string
  priorityId: string | undefined
}

export function MilestoneBlock({ goal, milestone, tasks, today, priorityId, onStatus, onOpen }: Props) {
  const { user } = useAuth()
  const [expanded, setExpanded] = useState(false)
  const [editing, setEditing] = useState(false)
  const [sure, setSure] = useState(false)
  const week = periodRange('week', milestone.week, 1)
  const [title, setTitle] = useState('')
  const [day, setDay] = useState(today >= week.start && today <= week.end ? today : week.start)
  const mine = tasks.filter((t) => t.milestoneId === milestone.id).sort((a, b) => (a.day ?? '').localeCompare(b.day ?? '') || a.createdAt - b.createdAt)
  const progress = milestoneProgress(milestone, tasks)

  const add = () => {
    if (!user || !title.trim()) return
    void addTask(user.uid, { title: title.trim(), order: Date.now(), goalId: goal.id, milestoneId: milestone.id, day, labelId: goal.labelId, priorityId })
    setTitle('')
  }

  return (
    <div className="flex flex-col gap-2 rounded-xl border-[1.5px] border-line p-3">
      <div className="flex flex-wrap items-center gap-2">
        {mine.length === 0 && <Checkbox checked={milestone.done} label={`done: ${milestone.title}`} onChange={(on) => user && setDone(user.uid, 'milestones', milestone.id, on)} />}
        <button type="button" aria-expanded={expanded} onClick={() => setExpanded(!expanded)} className="flex-1 min-w-[140px] min-h-[36px] flex items-center gap-2 bg-transparent border-0 p-0 text-left text-text">
          <span aria-hidden className="text-muted">{expanded ? '▾' : '▸'}</span>
          <span className={`text-sm font-bold break-words ${progress.complete ? 'line-through text-muted' : ''}`}>{milestone.title}</span>
          {mine.length > 0 && (
            <span className="font-mono text-[11px] text-muted">
              {mine.filter((t) => t.status === 'done').length}/{mine.length}
            </span>
          )}
        </button>
        <Deadline
          title={milestone.title}
          deadline={milestone.deadline}
          today={today}
          complete={progress.complete}
          onMove={(deadline) => user && saveMilestone(user.uid, milestone.id, { title: milestone.title, deadline })}
          onDone={() => user && setDone(user.uid, 'milestones', milestone.id, true)}
        />
        <button type="button" onClick={() => setEditing(true)} className="min-h-[36px] bg-transparent border-0 p-0 text-xs font-bold text-muted">
          edit
        </button>
      </div>

      {expanded && (
        <div className="flex flex-col gap-1 pl-4">
          {mine.map((t) => (
            <TodoRow key={t.id} task={t} when={t.day ? shortDayLabel(t.day).toLowerCase() : ''} onStatus={onStatus} onOpen={onOpen} />
          ))}
          <div className="flex flex-wrap gap-2">
            <input
              value={title}
              placeholder="+ to-do"
              aria-label={`new to-do for ${milestone.title}`}
              onChange={(e) => setTitle(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && add()}
              className={`${fieldCls} !w-auto flex-1 min-w-[140px]`}
            />
            <input type="date" aria-label="day" value={day} onChange={(e) => setDay(e.target.value || day)} className={`${fieldCls} !w-40`} />
            <Button onClick={add} disabled={!title.trim()}>
              add
            </Button>
          </div>
        </div>
      )}

      {editing && (
        <EditDialog
          heading="edit milestone"
          initial={{ title: milestone.title, deadline: milestone.deadline, labelId: '', note: '' }}
          onSave={(d) => user && saveMilestone(user.uid, milestone.id, d)}
          onClose={() => {
            setEditing(false)
            setSure(false)
          }}
        >
          {milestone.done && (
            <Button variant="ghost" onClick={() => user && setDone(user.uid, 'milestones', milestone.id, false)}>
              not done yet
            </Button>
          )}
          <Button
            variant="ghost"
            onClick={() => {
              if (!sure) return setSure(true)
              if (user) deleteMilestone(user.uid, milestone.id, tasks)
              setEditing(false)
            }}
          >
            {sure ? 'really delete? its to-dos stay' : 'delete milestone'}
          </Button>
        </EditDialog>
      )}
    </div>
  )
}
