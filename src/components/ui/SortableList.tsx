import type { ReactNode } from 'react'
import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useDraggable, useDroppable, useSensor, useSensors } from '@dnd-kit/core'
import { moveId } from '../../lib/labels-core'

interface Props<T extends { id: string }> {
  items: T[]
  /** used for the drag handle's accessible name */
  nameOf: (item: T) => string
  onReorder: (ids: string[]) => void
  render: (item: T) => ReactNode
}

function Row({ id, name, children }: { id: string; name: string; children: ReactNode }) {
  const { setNodeRef: setDragRef, setActivatorNodeRef, listeners, attributes, transform, isDragging } = useDraggable({ id })
  const { setNodeRef: setDropRef, isOver } = useDroppable({ id })
  return (
    <li
      ref={(el) => {
        setDragRef(el)
        setDropRef(el)
      }}
      style={{ transform: transform ? `translate(0, ${transform.y}px)` : undefined }}
      className={`flex gap-1.5 items-start rounded-xl border-t border-[#2E2A36] py-2.5 ${isDragging ? 'relative z-10 bg-surface-2' : ''} ${isOver && !isDragging ? 'bg-surface-2/60' : ''}`}
    >
      <button
        type="button"
        ref={setActivatorNodeRef}
        {...listeners}
        {...attributes}
        aria-label={`drag to reorder ${name}`}
        className="w-8 h-11 shrink-0 cursor-grab touch-none bg-transparent border-0 p-0 text-muted"
      >
        <svg width="14" height="18" viewBox="0 0 14 18" fill="currentColor" aria-hidden="true" className="mx-auto">
          {[3, 9, 15].flatMap((y) => [4, 10].map((x) => <circle key={`${x}-${y}`} cx={x} cy={y} r="1.6" />))}
        </svg>
      </button>
      <div className="flex-1 min-w-0">{children}</div>
    </li>
  )
}

/** A vertical list you can drag to reorder. */
export function SortableList<T extends { id: string }>({ items, nameOf, onReorder, render }: Props<T>) {
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }), useSensor(KeyboardSensor))
  const ids = items.map((i) => i.id)
  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={({ active, over }) => {
        if (over && over.id !== active.id) onReorder(moveId(ids, String(active.id), String(over.id)))
      }}
    >
      <ul className="list-none m-0 p-0 flex flex-col">
        {items.map((item) => (
          <Row key={item.id} id={item.id} name={nameOf(item)}>
            {render(item)}
          </Row>
        ))}
      </ul>
    </DndContext>
  )
}
