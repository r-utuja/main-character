import { deleteDoc, doc, updateDoc } from 'firebase/firestore'
import { useAuth } from '../../hooks/useAuth'
import { useCollection } from '../../hooks/useCollection'
import { useLabels } from '../../hooks/useLabels'
import { db } from '../../lib/firebase'
import { addTask } from '../../lib/tasks'
import { defaultPriorityId } from '../../lib/tasks-core'
import { toast } from '../../lib/toast'
import { safeWrite } from '../../lib/write'
import type { Parked } from '../../types'
import { Button } from '../ui/Button'
import { Card } from '../ui/Card'
import { cardTitleCls, loadingCls } from '../ui/formClasses'
import { TrashIcon } from '../ui/TrashIcon'

/** Thoughts parked during pomodoros: make a to-do, call it done, or delete it. */
export function ParkedList() {
  const { user } = useAuth()
  const priorities = useLabels('priority')
  const { items, loading } = useCollection<Omit<Parked, 'id'>>('parked')
  const open = items.filter((p) => !p.cleared).sort((a, b) => a.createdAt - b.createdAt)
  const ref = (id: string) => doc(db, 'users', user?.uid ?? '', 'parked', id)
  const clear = (id: string) => user && void safeWrite(() => updateDoc(ref(id), { cleared: true }))

  const toTodo = async (id: string, title: string) => {
    if (!user) return
    if (!(await addTask(user.uid, { title, order: new Date().getTime(), priorityId: defaultPriorityId(priorities.all) }))) return
    clear(id)
    toast('added to your list.')
  }

  return (
    <Card className="flex flex-col gap-3">
      <h2 className={cardTitleCls}>parked thoughts</h2>
      {loading && <p className={loadingCls}>LOADING…</p>}
      {!loading && open.length === 0 && <p className="m-0 text-sm text-muted">nothing parked. quiet head.</p>}
      {open.map((p) => (
        <div key={p.id} className="flex flex-wrap items-center gap-2 border-t border-[#2E2A36] pt-3">
          <span className="flex-1 min-w-[160px] text-sm break-words">{p.text}</span>
          <Button variant="ghost" onClick={() => void toTodo(p.id, p.text)}>
            add to to-do
          </Button>
          <Button variant="ghost" onClick={() => clear(p.id)}>
            done
          </Button>
          <button
            type="button"
            aria-label={`delete thought ${p.text}`}
            onClick={() => user && void safeWrite(() => deleteDoc(ref(p.id)))}
            className="w-11 h-11 inline-flex items-center justify-center bg-transparent border-0 p-0 text-muted hover:text-text"
          >
            <TrashIcon />
          </button>
        </div>
      ))}
    </Card>
  )
}
