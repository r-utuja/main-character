import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useCollection } from '../../hooks/useCollection'
import { useLabels } from '../../hooks/useLabels'
import { useTasks } from '../../hooks/useTasks'
import { byPriority } from '../../lib/tasks-core'
import type { Plan } from '../../types'
import { LabelChip } from '../labels/LabelChip'
import { TaskMeta } from '../tasks/TaskMeta'
import { TaskPanel } from '../tasks/TaskPanel'
import { useMoveTask } from '../tasks/useMoveTask'
import { Button } from '../ui/Button'
import { cardTitleCls, loadingCls } from '../ui/formClasses'

/** Only what is ongoing, most important first. */
export function Ongoing({ today }: { today: string }) {
  const { tasks, loading } = useTasks()
  const priorities = useLabels('priority')
  const activity = useLabels('activity')
  const { items: plans } = useCollection<Omit<Plan, 'id'>>('plans')
  const { move, dialog } = useMoveTask(tasks)
  const navigate = useNavigate()
  const [openId, setOpenId] = useState<string | null>(null)
  const open = tasks.find((t) => t.id === openId)
  const ongoing = byPriority(tasks.filter((t) => t.status === 'ongoing' && !t.archived), priorities.all)

  return (
    <section className="bg-surface border-[1.5px] border-line rounded-card px-5 py-[18px] flex flex-col gap-3">
      <h2 className={cardTitleCls}>ongoing</h2>
      {loading ? (
        <p className={loadingCls}>LOADING…</p>
      ) : ongoing.length === 0 ? (
        <p className="m-0 text-sm text-muted border-t border-[#2E2A36] pt-3">
          nothing ongoing. <Link to="/board">pick something from your list →</Link>
        </p>
      ) : (
        ongoing.map((t) => {
          const priority = t.priorityId ? priorities.byId.get(t.priorityId) : undefined
          return (
            <div key={t.id} className="flex flex-wrap items-center gap-3 border-t border-[#2E2A36] pt-3">
              <button type="button" onClick={() => setOpenId(t.id)} className="flex-1 min-w-[180px] flex flex-col items-start gap-1.5 bg-transparent border-0 p-0 text-left text-text">
                <span className="text-[15px] font-semibold break-words">{t.title}</span>
                <span className="flex flex-wrap items-center gap-2">
                  {priority && <LabelChip label={priority} selected={false} />}
                  <TaskMeta task={t} today={today} label={t.labelId ? activity.byId.get(t.labelId) : undefined} planTitle={plans.find((p) => p.id === t.planId)?.title} />
                </span>
              </button>
              <div className="flex flex-wrap gap-2">
                <Button className="shadow-none" onClick={() => navigate(`/focus?task=${t.id}`)}>
                  focus
                </Button>
                <Button variant="ghost" onClick={() => move(t, 'review')}>
                  send to review
                </Button>
                <Button variant="ghost" onClick={() => move(t, 'done')}>
                  done
                </Button>
              </div>
            </div>
          )
        })
      )}
      {open && <TaskPanel key={open.id} task={open} onClose={() => setOpenId(null)} />}
      {dialog}
    </section>
  )
}
