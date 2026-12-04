import { useState } from 'react'
import { useAuth } from '../../hooks/useAuth'
import { useLabels } from '../../hooks/useLabels'
import { addTask } from '../../lib/tasks'
import { defaultPriorityId } from '../../lib/tasks-core'
import { toast } from '../../lib/toast'
import { Button } from '../ui/Button'
import { fieldCls } from '../ui/formClasses'

/** "what's next", with a button that turns it into a to-do. */
export function NextBox({ value, onSave }: { value: string; onSave: (v: string) => void }) {
  const { user } = useAuth()
  const priorities = useLabels('priority')
  const [text, setText] = useState(value)
  const [added, setAdded] = useState(false)

  const toTodo = () => {
    if (!user || !text.trim()) return
    void addTask(user.uid, { title: text.trim(), order: Date.now(), priorityId: defaultPriorityId(priorities.all) })
    toast('added to your list.')
    setAdded(true)
  }

  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-sm font-semibold">what&apos;s next</span>
      <div className="flex gap-2">
        <input
          aria-label="what's next"
          placeholder="what's next"
          value={text}
          onChange={(e) => {
            setText(e.target.value)
            setAdded(false)
          }}
          // clicking the button must not save first, or this box is rebuilt under the click
          onBlur={(e) => !e.relatedTarget?.hasAttribute('data-next') && text.trim() !== value && onSave(text.trim())}
          onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
          className={`${fieldCls} flex-1 min-w-0`}
        />
        <Button
          data-next
          variant="ghost"
          disabled={!text.trim() || added}
          onClick={() => {
            toTodo()
            if (text.trim() !== value) onSave(text.trim())
          }}
        >
          {added ? 'added' : 'add to to-do'}
        </Button>
      </div>
    </div>
  )
}
