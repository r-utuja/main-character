import { useState } from 'react'
import { PlanCard } from '../components/plans/PlanCard'
import { PlanPanel } from '../components/plans/PlanPanel'
import { QuickAdd } from '../components/tasks/QuickAddTask'
import { TaskPanel } from '../components/tasks/TaskPanel'
import { useMoveTask } from '../components/tasks/useMoveTask'
import { loadingCls, pageTitleCls } from '../components/ui/formClasses'
import { useAuth } from '../hooks/useAuth'
import { useCollection } from '../hooks/useCollection'
import { useLabels } from '../hooks/useLabels'
import { useNow } from '../hooks/useNow'
import { useTasks } from '../hooks/useTasks'
import { useUserDoc } from '../hooks/useUserDoc'
import { dayKey } from '../lib/dates'
import { addPlan } from '../lib/plans'
import { periodFor, periodRange, periodTitle, shiftPeriod } from '../lib/plans-core'
import { defaultPriorityId } from '../lib/tasks-core'
import type { Horizon, Plan } from '../types'

const HORIZONS: Horizon[] = ['day', 'week', 'month']

export default function Plans() {
  const { user } = useAuth()
  const { settings } = useUserDoc()
  const today = dayKey(useNow(), settings.dayStartHour)
  const wso = settings.weekStartsOn
  const { items: plans, loading } = useCollection<Omit<Plan, 'id'>>('plans')
  const { tasks } = useTasks()
  const activity = useLabels('activity')
  const priorities = useLabels('priority')
  const { move, dialog } = useMoveTask(tasks)
  // how many periods away from the current one each column is looking
  const [offsets, setOffsets] = useState<Record<Horizon, number>>({ day: 0, week: 0, month: 0 })
  const [planId, setPlanId] = useState<string | null>(null)
  const [taskId, setTaskId] = useState<string | null>(null)
  const openPlan = plans.find((p) => p.id === planId)
  const openTask = tasks.find((t) => t.id === taskId)

  const column = (horizon: Horizon) => {
    const current = periodFor(horizon, today, wso)
    const period = shiftPeriod(horizon, current, offsets[horizon], wso)
    const title = periodTitle(horizon, period, today, wso)
    const list = plans.filter((p) => !p.dropped && p.horizon === horizon && p.period === period).sort((a, b) => a.deadline.localeCompare(b.deadline) || a.createdAt - b.createdAt)
    const step = (n: number) => setOffsets((o) => ({ ...o, [horizon]: o[horizon] + n }))
    const arrow = 'w-11 h-11 shrink-0 bg-transparent border-0 text-text text-xl'
    return (
      <section key={horizon} className="bg-[#17151C] border-[1.5px] border-[#2E2A36] rounded-[22px] p-3 flex flex-col gap-3">
        <div className="flex items-center justify-between gap-1">
          <button type="button" aria-label={`previous ${horizon}`} onClick={() => step(-1)} className={arrow}>
            ‹
          </button>
          <h2 className="m-0 font-display text-[22px] font-extrabold tracking-[-0.02em] text-center">{title}</h2>
          <button type="button" aria-label={`next ${horizon}`} onClick={() => step(1)} className={arrow}>
            ›
          </button>
        </div>
        {list.length === 0 && <p className="m-0 px-1 text-sm text-muted">nothing planned. that&apos;s allowed.</p>}
        {list.map((p) => (
          <PlanCard
            key={p.id}
            plan={p}
            tasks={tasks}
            today={today}
            label={p.labelId ? activity.byId.get(p.labelId) : undefined}
            priorityId={defaultPriorityId(priorities.active)}
            onTaskStatus={move}
            onOpenTask={(t) => setTaskId(t.id)}
            onOpen={() => setPlanId(p.id)}
          />
        ))}
        <QuickAdd
          placeholder="new goal"
          onAdd={(name) => user && void addPlan(user.uid, { title: name, horizon, period, deadline: periodRange(horizon, period, wso).end })}
        />
      </section>
    )
  }

  return (
    <>
      <div className="flex flex-col gap-2.5">
        <h1 className={pageTitleCls}>
          loose <span className="text-college">plans.</span>
        </h1>
        <span className="text-[15px] text-muted">a goal and a date. add to-dos under it if that helps.</span>
      </div>
      {loading ? (
        <p className={loadingCls}>LOADING…</p>
      ) : (
        <div className="grid gap-[18px] items-start [grid-template-columns:repeat(auto-fit,minmax(min(300px,100%),1fr))]">{HORIZONS.map(column)}</div>
      )}
      {openPlan && <PlanPanel key={openPlan.id} plan={openPlan} onClose={() => setPlanId(null)} />}
      {openTask && <TaskPanel key={openTask.id} task={openTask} onClose={() => setTaskId(null)} />}
      {dialog}
    </>
  )
}
