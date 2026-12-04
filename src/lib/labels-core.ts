// Pure label data and helpers. Nothing here touches Firebase.
import type { Label, LabelKind, Priority } from '../types'

type Seed = [id: string, name: string, color: string]

const seeds = (kind: LabelKind, list: Seed[]): Label[] =>
  list.map(([id, name, color], order) => ({
    id,
    kind,
    name,
    color,
    order,
    archived: false,
    ...(kind === 'activity' ? { isLeak: id === 'leak' } : {}),
  }))

/**
 * Seed labels use fixed ids. Activity ids equal the v1 category names, so old data maps straight across
 * and running a seed twice can never make duplicates.
 */
export const SEED_LABELS: Label[] = [
  ...seeds('activity', [
    ['college', 'college', '#B8A6FF'],
    ['placement', 'placement', '#86CBFF'],
    ['exploration', 'exploration', '#FF8FB8'],
    ['startup', 'startup', '#FFA36C'],
    ['other', 'other', '#8F87A0'],
    ['sleep', 'sleep', '#9DB0FF'],
    ['leak', 'leak', '#FFC9A3'],
  ]),
  ...seeds('money', [
    ['money-food', 'food & cafés', '#FFA36C'],
    ['money-transport', 'transport', '#86CBFF'],
    ['money-subscriptions', 'subscriptions', '#B8A6FF'],
    ['money-shopping', 'shopping', '#FF8FB8'],
    ['money-outings', 'outings', '#CDF56A'],
    ['money-study', 'study stuff', '#D9D3E2'],
    ['money-other', 'other', '#8F87A0'],
  ]),
  ...seeds('priority', [
    ['priority-urgent', 'urgent', '#FFA36C'],
    ['priority-high', 'high', '#FFE27A'],
    ['priority-medium', 'medium', '#86CBFF'],
    ['priority-low', 'low', '#8F87A0'],
  ]),
]

const PRIORITY_IDS: Record<Priority, string> = { high: 'priority-high', med: 'priority-medium', low: 'priority-low' }

export function priorityLabelId(priority: Priority | undefined): string {
  return PRIORITY_IDS[priority ?? 'med'] ?? 'priority-medium'
}

/** v1 money category name to money label id. Unknown names land in "other". */
export function moneyLabelId(cat: string | undefined): string {
  return SEED_LABELS.find((l) => l.kind === 'money' && l.name === cat)?.id ?? 'money-other'
}

/** Labels of one kind in the user's order. */
export function labelsOfKind<T extends Pick<Label, 'kind' | 'order'>>(labels: T[], kind: LabelKind): T[] {
  return labels.filter((l) => l.kind === kind).sort((a, b) => a.order - b.order)
}

/** Order value that puts a new item at the end. */
export function nextOrder(items: { order: number }[]): number {
  return items.reduce((max, i) => Math.max(max, i.order), -1) + 1
}

/** Move `fromId` to where `toId` sits. Returns the ids in their new order. */
export function moveId(ids: string[], fromId: string, toId: string): string[] {
  const to = ids.indexOf(toId)
  if (fromId === toId || to < 0 || !ids.includes(fromId)) return ids
  const rest = ids.filter((id) => id !== fromId)
  rest.splice(to, 0, fromId)
  return rest
}

/** v1 weekly budgets by category, now read from activity label targets. */
export function weeklyTargets(labels: Label[]): Record<'college' | 'placement' | 'exploration' | 'startup', number> {
  const of = (id: string) => labels.find((l) => l.id === id && !l.archived)?.weeklyTargetHours ?? 0
  return { college: of('college'), placement: of('placement'), exploration: of('exploration'), startup: of('startup') }
}
