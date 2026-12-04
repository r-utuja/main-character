import { useState } from 'react'
import { deadlineInfo } from '../../lib/deadline'
import { DeadlineText } from '../tasks/TaskMeta'
import { Button } from '../ui/Button'
import { fieldCls } from '../ui/formClasses'

interface Props {
  title: string
  deadline: string
  today: string
  complete: boolean
  onMove: (deadline: string) => void
  onDone: () => void
}

/** "in 3 days" / "today" / "passed", and for a passed one: move it or call it done. */
export function Deadline({ title, deadline, today, complete, onMove, onDone }: Props) {
  const [moving, setMoving] = useState(false)
  if (complete) return <span className="font-mono text-[11px] text-lime">done</span>
  if (!deadlineInfo(deadline, today).passed) return <DeadlineText deadline={deadline} today={today} />
  return (
    <span className="flex flex-wrap items-center gap-2">
      <DeadlineText deadline={deadline} today={today} />
      {moving ? (
        <input
          type="date"
          autoFocus
          min={today}
          aria-label={`new deadline for ${title}`}
          className={`${fieldCls} !w-44`}
          onBlur={() => setMoving(false)}
          onChange={(e) => {
            if (e.target.value < today) return
            onMove(e.target.value)
            setMoving(false)
          }}
        />
      ) : (
        <>
          <Button variant="ghost" onClick={() => setMoving(true)}>
            move deadline
          </Button>
          <Button variant="ghost" onClick={onDone}>
            mark done
          </Button>
        </>
      )}
    </span>
  )
}
