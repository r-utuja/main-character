import { useEffect } from 'react'
import { archiveTasks } from '../lib/tasks'
import { isStale, onBoard } from '../lib/tasks-core'
import type { Task } from '../types'
import { useAuth } from './useAuth'
import { useCollection } from './useCollection'
import { useNow } from './useNow'
import { useUserDoc } from './useUserDoc'

/** All to-dos, plus the ones still on the board. */
export function useTasks() {
  const { settings } = useUserDoc()
  const now = useNow()
  const { items, loading } = useCollection<Omit<Task, 'id'>>('tasks')
  return { tasks: items, visible: onBoard(items, now.getTime(), settings.doneVisibleHours), loading }
}

/** Marks done tasks as archived once their time in Done is up. Runs once, in the page shell. */
export function useAutoArchive() {
  const { user } = useAuth()
  const { settings, loading } = useUserDoc()
  const now = useNow()
  const { items } = useCollection<Omit<Task, 'id'>>('tasks')
  const stale = loading ? [] : items.filter((t) => !t.archived && isStale(t, now.getTime(), settings.doneVisibleHours)).map((t) => t.id)
  const key = stale.join(',')

  useEffect(() => {
    if (user && key) archiveTasks(user.uid, key.split(','))
  }, [user, key])
}
