import type { UserDoc } from '../types'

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
    monthlyBudget: 10000,
    mvdTodos: ['10 min of piano', 'drink water + eat properly', 'one tiny task'],
    mvdRitualIds: null,
    promptDeck: null,
    dayWrapped: true,
    appearance: { accent: '#CDF56A', dotGrid: true, reduceMotion: false, compact: false },
    activeTimer: null,
  }
}
