import { useState } from 'react'
import { TaskBoard } from '../components/tasks/TaskBoard'
import { TaskList } from '../components/tasks/TaskList'
import { TaskPanel } from '../components/tasks/TaskPanel'
import { useMoveTask } from '../components/tasks/useMoveTask'
import { Segmented } from '../components/ui/Segmented'
import { loadingCls, pageTitleCls } from '../components/ui/formClasses'
import { useAuth } from '../hooks/useAuth'
import { useCollection } from '../hooks/useCollection'
import { useNow } from '../hooks/useNow'
import { useTasks } from '../hooks/useTasks'
import { useUserDoc } from '../hooks/useUserDoc'
import { dayKey } from '../lib/dates'
import { readPref, writePref } from '../lib/prefs'
import type { Plan } from '../types'

type View = 'list' | 'board'

export default function Board() {
  const { user } = useAuth()
  const { settings } = useUserDoc()
  const today = dayKey(useNow(), settings.dayStartHour)
  const { tasks, visible, loading } = useTasks()
  const { items: plans } = useCollection<Omit<Plan, 'id'>>('plans')
  const { move, dialog } = useMoveTask(tasks)
  const [view, setView] = useState<View>(() => (readPref('mc.boardView') === 'board' ? 'board' : 'list'))
  const [openId, setOpenId] = useState<string | null>(null)
  const open = tasks.find((t) => t.id === openId)

  const pick = (next: View) => {
    setView(next)
    writePref('mc.boardView', next)
  }

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className={pageTitleCls}>
          your <span className="text-lime">to-dos.</span>
        </h1>
        <Segmented
          label="View"
          value={view}
          onChange={pick}
          options={[
            { value: 'list', label: 'list' },
            { value: 'board', label: 'board' },
          ]}
        />
      </div>

      {loading || !user ? (
        <p className={loadingCls}>LOADING…</p>
      ) : view === 'list' ? (
        <TaskList uid={user.uid} all={tasks} visible={visible} plans={plans} today={today} onStatus={move} onOpen={(t) => setOpenId(t.id)} />
      ) : (
        <TaskBoard visible={visible} plans={plans} today={today} limit={settings.ongoingLimit} onStatus={move} onOpen={(t) => setOpenId(t.id)} />
      )}

      {open && <TaskPanel key={open.id} task={open} onClose={() => setOpenId(null)} />}
      {dialog}
    </>
  )
}
