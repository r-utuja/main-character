import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useLabels } from '../../hooks/useLabels'
import { useTasks } from '../../hooks/useTasks'
import { topTasks } from '../../lib/tasks-core'
import { LabelChip } from '../labels/LabelChip'
import { TaskMeta } from '../tasks/TaskMeta'
import { TaskPanel } from '../tasks/TaskPanel'
import { useMoveTask } from '../tasks/useMoveTask'
import { Button } from '../ui/Button'
import { Checkbox } from '../ui/Checkbox'
import { cardTitleCls, loadingCls } from '../ui/formClasses'

/** The three most important to-dos that aren't done. */
export function TopThree({ today }: { today: string }) {
  const { tasks, loading } = useTasks()
  const priorities = useLabels('priority')
  const activity = useLabels('activity')
  const { move, dialog } = useMoveTask(tasks)
  const navigate = useNavigate()
  const [openId, setOpenId] = useState<string | null>(null)
  const open = tasks.find((t) => t.id === openId)
  const top = topTasks(tasks, priorities.all, 3)

  return (
    <section className="bg-surface border-[1.5px] border-line rounded-card px-5 py-[18px] flex flex-col gap-3">
      <div className="flex justify-between items-baseline">
        <h2 className={cardTitleCls}>top 3</h2>
        <Link to="/board" className="text-xs font-bold">
          see all →
        </Link>
      </div>
      {loading ? (
        <p className={loadingCls}>LOADING…</p>
      ) : top.length === 0 ? (
        <p className="m-0 text-sm text-muted border-t border-[#2E2A36] pt-3">
          nothing waiting. <Link to="/board">add something to your list →</Link>
        </p>
      ) : (
        top.map((t) => {
          const priority = t.priorityId ? priorities.byId.get(t.priorityId) : undefined
          return (
            <div key={t.id} className="flex flex-wrap items-center gap-2 border-t border-[#2E2A36] pt-3">
              <Checkbox checked={false} label={`done: ${t.title}`} onChange={() => move(t, 'done')} />
              <button type="button" onClick={() => setOpenId(t.id)} className="flex-1 min-w-[180px] flex flex-col items-start gap-1.5 bg-transparent border-0 p-0 text-left text-text">
                <span className="text-[15px] font-semibold break-words">{t.title}</span>
                <span className="flex flex-wrap items-center gap-2">
                  {priority && <LabelChip label={priority} selected={false} />}
                  <TaskMeta task={t} today={today} label={t.labelId ? activity.byId.get(t.labelId) : undefined} />
                  {t.status === 'ongoing' && <span className="font-mono text-[11px] text-lime">ongoing</span>}
                </span>
              </button>
              <Button className="shadow-none" onClick={() => navigate(`/focus?task=${t.id}`)}>
                focus
              </Button>
            </div>
          )
        })
      )}
      {open && <TaskPanel key={open.id} task={open} onClose={() => setOpenId(null)} />}
      {dialog}
    </section>
  )
}
