import { labelsOfKind } from '../lib/labels-core'
import type { Label, LabelKind } from '../types'
import { useCollection } from './useCollection'

/** Labels of one kind, in the user's order. */
export function useLabels(kind: LabelKind) {
  const { items, loading } = useCollection<Omit<Label, 'id'>>('labels')
  const all = labelsOfKind(items, kind)
  return { all, byId: new Map(all.map((l) => [l.id, l])), loading }
}
