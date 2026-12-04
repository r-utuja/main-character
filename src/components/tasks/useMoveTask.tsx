import { useState } from 'react'
import { useAuth } from '../../hooks/useAuth'
import { useUserDoc } from '../../hooks/useUserDoc'
import { setStatus } from '../../lib/tasks'
import { overLimit } from '../../lib/tasks-core'
import type { Task, TaskStatus } from '../../types'
import { Button } from '../ui/Button'
import { Modal } from '../ui/Modal'

/** Move a to-do between columns, asking first if the optional ongoing limit is full. */
export function useMoveTask(tasks: Task[]) {
  const { user } = useAuth()
  const { settings } = useUserDoc()
  const [asking, setAsking] = useState<Task | null>(null)
  const ongoing = tasks.filter((t) => t.status === 'ongoing' && !t.archived).length

  const move = (task: Task, status: TaskStatus) => {
    if (!user || task.status === status) return
    if (status === 'ongoing' && overLimit(ongoing, settings.ongoingLimit)) setAsking(task)
    else setStatus(user.uid, task, status)
  }

  const dialog = (
    <Modal open={!!asking} onClose={() => setAsking(null)} title="ongoing is full">
      <div className="flex flex-col gap-4">
        <h2 className="m-0 font-display text-[26px] font-extrabold">finish something first?</h2>
        <p className="m-0 text-sm text-text-soft">
          you have {ongoing} ongoing and your limit is {settings.ongoingLimit}. fewer at once means more actually done.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => setAsking(null)}>ok, finish something</Button>
          <Button
            variant="ghost"
            onClick={() => {
              if (user && asking) setStatus(user.uid, asking, 'ongoing')
              setAsking(null)
            }}
          >
            move it anyway
          </Button>
        </div>
      </div>
    </Modal>
  )

  return { move, dialog }
}
