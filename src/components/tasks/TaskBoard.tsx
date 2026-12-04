import type { ReactNode } from 'react'
import { DndContext, PointerSensor, useDraggable, useDroppable, useSensor, useSensors } from '@dnd-kit/core'
import { useLabels } from '../../hooks/useLabels'
import { STATUSES, byPriority } from '../../lib/tasks-core'
import type { Plan, Task, TaskStatus } from '../../types'
import { LabelChip } from '../labels/LabelChip'
import { TaskMeta } from './TaskMeta'

const EMPTY: Record<TaskStatus, string> = {
  todo: 'fed by your list.',
  ongoing: 'drag one here to start.',
  review: 'waiting for a second look.',
  done: 'wins land here.',
}

function Column({ status, name, count, children }: { status: TaskStatus; name: string; count: number; children: ReactNode }) {
  const { setNodeRef, isOver } = useDroppable({ id: status })
  return (
    <section ref={setNodeRef} className={`bg-[#17151C] rounded-[18px] border-[1.5px] p-3 flex flex-col gap-2.5 min-h-[200px] ${isOver ? 'border-lime' : 'border-[#2E2A36]'}`}>
      <div className="flex items-center gap-2 px-1 pt-1">
        <h3 className="m-0 font-mono text-xs font-semibold tracking-[0.08em] uppercase">{name}</h3>
        <span className="font-mono text-[11px] text-muted">{count}</span>
      </div>
      {children}
    </section>
  )
}

function Card({ id, onOpen, children }: { id: string; onOpen: () => void; children: ReactNode }) {
  const { setNodeRef, listeners, attributes, transform, isDragging } = useDraggable({ id })
  return (
    <button
      type="button"
      ref={setNodeRef}
      {...listeners}
      {...attributes}
      onClick={onOpen}
      style={{ transform: transform ? `translate(${transform.x}px, ${transform.y}px)` : undefined }}
      className={`touch-none flex flex-col items-start gap-2 text-left bg-surface border-[1.5px] border-line rounded-[14px] p-3 text-text ${isDragging ? 'relative z-20 border-lime' : ''}`}
    >
      {children}
    </button>
  )
}

interface Props {
  visible: Task[]
  plans: Plan[]
  today: string
  limit: number
  onStatus: (task: Task, status: TaskStatus) => void
  onOpen: (task: Task) => void
}

export function TaskBoard({ visible, plans, today, limit, onStatus, onOpen }: Props) {
  const priorities = useLabels('priority')
  const activity = useLabels('activity')
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }))

  return (
    <DndContext
      sensors={sensors}
      onDragEnd={({ active, over }) => {
        const task = visible.find((t) => t.id === active.id)
        if (task && over) onStatus(task, over.id as TaskStatus)
      }}
    >
      <div className="grid gap-4 items-start [grid-template-columns:repeat(auto-fit,minmax(min(230px,100%),1fr))]">
        {STATUSES.map((s) => {
          const list = byPriority(visible.filter((t) => t.status === s.value), priorities.all)
          const count = s.value === 'ongoing' && limit > 0 ? `${list.length}/${limit}` : null
          return (
            <Column key={s.value} status={s.value} name={count ? `${s.name} ${count}` : s.name} count={list.length}>
              {list.map((t) => {
                const priority = t.priorityId ? priorities.byId.get(t.priorityId) : undefined
                return (
                  <Card key={t.id} id={t.id} onOpen={() => onOpen(t)}>
                    <span className={`text-sm font-semibold break-words ${t.status === 'done' ? 'line-through text-muted' : ''}`}>{t.title}</span>
                    {priority && <LabelChip label={priority} selected={false} />}
                    <TaskMeta task={t} today={today} label={t.labelId ? activity.byId.get(t.labelId) : undefined} planTitle={plans.find((p) => p.id === t.planId)?.title} />
                  </Card>
                )
              })}
              {list.length === 0 && <span className="text-xs text-muted px-1 py-2">{EMPTY[s.value]}</span>}
            </Column>
          )
        })}
      </div>
    </DndContext>
  )
}
