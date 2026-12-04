import type { Goal, Milestone } from '../types'
import { useCollection } from './useCollection'

export function useGoals() {
  const goals = useCollection<Omit<Goal, 'id'>>('goals')
  const milestones = useCollection<Omit<Milestone, 'id'>>('milestones')
  return { goals: goals.items as Goal[], milestones: milestones.items as Milestone[], loading: goals.loading || milestones.loading }
}
