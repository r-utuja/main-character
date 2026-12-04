import type { SlotCat, UserDoc, WorkCat } from '../types'

export const WORK_CATS: WorkCat[] = ['college', 'placement', 'exploration', 'startup', 'other']
export const SLOT_CATS: SlotCat[] = [...WORK_CATS, 'sleep', 'leak']

export const CAT_COLORS: Record<SlotCat, string> = {
  college: '#B8A6FF',
  placement: '#86CBFF',
  exploration: '#FF8FB8',
  startup: '#FFA36C',
  other: '#8F87A0',
  sleep: '#2A2631',
  leak: '#FFA36C',
}

export const MONEY_CATS = [
  'food & cafés',
  'transport',
  'subscriptions',
  'shopping',
  'outings',
  'study stuff',
  'other',
]

export function defaultUserDoc(name: string, email: string): UserDoc {
  return {
    name,
    email,
    createdAt: Date.now(),
    dayStartHour: 0,
    pomodoro: { focus: 25, short: 5, long: 15, longEvery: 4, dailyGoal: 8, autoStartBreaks: false, sound: true, volume: 60, tabTitle: true },
    weekStartsOn: 1,
    avatarColor: '#FFA36C',
    doneVisibleHours: 24,
    ongoingLimit: 0,
    currency: '₹',
    mvdTodos: ['10 min of piano', 'drink water + eat properly', 'one tiny task'],
    mvdRitualIds: null,
    promptDeck: null,
    dayWrapped: true,
    appearance: { accent: '#CDF56A', dotGrid: true, reduceMotion: false, compact: false },
    weeklyBudgetHours: { college: 20, placement: 10, exploration: 6, startup: 10 },
    monthlyBudget: 10000,
    mvdTasks: ['10 min of piano', 'drink water + eat properly', 'one tiny task'],
    realityFactor: 1.4,
    sprintLengthDays: 14,
    wipLimit: 3,
    ticketCounters: { COL: 0, PLC: 0, EXP: 0, STR: 0, OTH: 0 },
    activeTimer: null,
  }
}

export const MONEY_COLORS: Record<string, string> = {
  'food & cafés': '#FFA36C',
  transport: '#86CBFF',
  subscriptions: '#B8A6FF',
  shopping: '#FF8FB8',
  outings: '#CDF56A',
  'study stuff': '#D9D3E2',
  other: '#8F87A0',
}
