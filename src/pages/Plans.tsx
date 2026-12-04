import { useState } from 'react'
import { format, parseISO } from 'date-fns'
import { GoalCard } from '../components/goals/GoalCard'
import { Arrows } from '../components/review/Arrows'
import { QuickAdd } from '../components/tasks/QuickAddTask'
import { TaskPanel } from '../components/tasks/TaskPanel'
import { useMoveTask } from '../components/tasks/useMoveTask'
import { loadingCls, pageTitleCls } from '../components/ui/formClasses'
import { useAuth } from '../hooks/useAuth'
import { useGoals } from '../hooks/useGoals'
import { useLabels } from '../hooks/useLabels'
import { useNow } from '../hooks/useNow'
import { useTasks } from '../hooks/useTasks'
import { useUserDoc } from '../hooks/useUserDoc'
import { dayKey } from '../lib/dates'
import { addGoal } from '../lib/goals'
import { periodRange, shiftPeriod } from '../lib/plans-core'
import { defaultPriorityId } from '../lib/tasks-core'

export default function Plans() {
  const { user } = useAuth()
  const { settings } = useUserDoc()
  const today = dayKey(useNow(), settings.dayStartHour)
  const [month, setMonth] = useState(today.slice(0, 7))
  const { goals, milestones, loading } = useGoals()
  const { tasks } = useTasks()
  const activity = useLabels('activity')
  const priorities = useLabels('priority')
  const { move, dialog } = useMoveTask(tasks)
  const [taskId, setTaskId] = useState<string | null>(null)
  const openTask = tasks.find((t) => t.id === taskId)
  const list = goals.filter((g) => g.month === month).sort((a, b) => a.deadline.localeCompare(b.deadline) || a.createdAt - b.createdAt)

  return (
    <>
      <div className="flex flex-col gap-2.5">
        <h1 className={pageTitleCls}>
          loose <span className="text-college">plans.</span>
        </h1>
        <span className="text-[15px] text-muted">a goal for the month, a few milestones, small to-dos. use only what helps.</span>
      </div>
      <Arrows title={format(parseISO(`${month}-01`), 'MMMM yyyy').toUpperCase()} onEarlier={() => setMonth(shiftPeriod('month', month, -1))} onLater={() => setMonth(shiftPeriod('month', month, 1))} />
      {loading ? (
        <p className={loadingCls}>LOADING…</p>
      ) : (
        <div className="flex flex-col gap-4 max-w-[860px]">
          {list.length === 0 && <p className="m-0 text-sm text-muted">no goals this month. that&apos;s allowed.</p>}
          {list.map((g) => (
            <GoalCard
              key={g.id}
              goal={g}
              milestones={milestones}
              tasks={tasks}
              today={today}
              label={g.labelId ? activity.byId.get(g.labelId) : undefined}
              priorityId={defaultPriorityId(priorities.all)}
              onStatus={move}
              onOpen={(t) => setTaskId(t.id)}
            />
          ))}
          <QuickAdd placeholder="+ goal" onAdd={(title) => user && void addGoal(user.uid, { title, month, deadline: periodRange('month', month).end })} />
        </div>
      )}
      {openTask && <TaskPanel key={openTask.id} task={openTask} onClose={() => setTaskId(null)} />}
      {dialog}
    </>
  )
}
