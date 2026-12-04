import { useState } from 'react'
import { useAuth } from '../../hooks/useAuth'
import { deleteTask } from '../../lib/tasks'
import type { Task } from '../../types'
import { TrashIcon } from '../ui/TrashIcon'

/** Trash button with a small "are you sure" popover. */
export function DeleteTask({ task, onDeleted, className = '' }: { task: Pick<Task, 'id' | 'title'>; onDeleted?: () => void; className?: string }) {
  const { user } = useAuth()
  const [asking, setAsking] = useState(false)

  return (
    <span className="relative shrink-0" onKeyDown={(e) => e.key === 'Escape' && setAsking(false)}>
      <button
        type="button"
        aria-label={`delete ${task.title}`}
        aria-expanded={asking}
        onClick={() => setAsking(!asking)}
        className={`w-11 h-11 inline-flex items-center justify-center bg-transparent border-0 p-0 text-muted hover:text-text ${asking ? '' : className}`}
      >
        <TrashIcon />
      </button>
      {asking && (
        <span role="alertdialog" aria-label="delete this to-do?" className="absolute right-0 top-12 z-30 w-52 flex flex-col gap-2 rounded-xl bg-surface-2 border-[1.5px] border-line-strong p-3">
          <span className="text-sm font-semibold">delete this to-do?</span>
          <span className="flex gap-2">
            <button
              type="button"
              onClick={() => {
                if (user) deleteTask(user.uid, task.id)
                setAsking(false)
                onDeleted?.()
              }}
              className="min-h-[36px] px-3 rounded-btn bg-lime text-ink border-0 text-xs font-extrabold"
            >
              delete
            </button>
            <button type="button" onClick={() => setAsking(false)} className="min-h-[36px] px-3 rounded-btn bg-transparent border-[1.5px] border-line-strong text-text text-xs font-bold">
              keep
            </button>
          </span>
        </span>
      )}
    </span>
  )
}
