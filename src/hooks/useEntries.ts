import { where } from 'firebase/firestore'
import type { Entry } from '../types'
import { useCollection } from './useCollection'

/** Tracked blocks for the days from `from` to `to`, both included. */
export function useEntries(from: string, to: string) {
  const { items, loading } = useCollection<Omit<Entry, 'id'>>('entries', [where('date', '>=', from), where('date', '<=', to)], from + to)
  return { entries: items as Entry[], loading }
}
