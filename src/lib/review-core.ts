// Pure helpers for the review page.
import { differenceInCalendarDays, getDaysInMonth, parseISO, startOfMonth, addMonths } from 'date-fns'
import { dayKey, weekRange } from './dates'
import type { Task } from '../types'

export const MOODS = ['#8F87A0', '#9DB0FF', '#6FDCE3', '#CDF56A', '#FFE27A']

export const SEED_PROMPTS = [
  'what made you laugh today?',
  'one thing you’d redo',
  'best thing you ate',
  'a song that fits today',
  'who made your day easier?',
  'what surprised you?',
  'one small thing you’re proud of',
  'what drained you?',
  'what gave you energy?',
  'if today was an episode, what’s the title?',
  'something you noticed on the way',
  'what did you learn by accident?',
  'a moment you want to keep',
  'what can wait until next week?',
  'who do you want to text back?',
  'the most main character thing you did',
  'what felt easier than expected?',
  'one thing you said no to',
  'what are you curious about right now?',
  'a tiny win nobody saw',
  'what would make tomorrow nicer?',
  'the weirdest part of today',
  'what did your body ask for?',
  'something you’re looking forward to',
  'a thought that kept coming back',
  'what did you do just for fun?',
  'one kind thing, given or received',
  'what colour was today, and why?',
  'advice from today-you to tomorrow-you',
  'what are you letting go of tonight?',
]

/** n different prompts from the deck, in random order. */
export function pickPrompts(deck: string[], n = 3, random: () => number = Math.random): string[] {
  const pool = [...deck]
  const out: string[] = []
  while (out.length < n && pool.length > 0) out.push(pool.splice(Math.floor(random() * pool.length), 1)[0])
  return out
}

export interface Answer {
  q: string
  a: string
}

/** Replace the answer to one question; an empty answer removes it. */
export function withAnswer(list: Answer[], q: string, a: string): Answer[] {
  const rest = list.filter((x) => x.q !== q)
  return a.trim() ? [...rest, { q, a: a.trim() }] : rest
}

export interface Win {
  id: string
  text: string
}

/** To-dos finished that day drop in by themselves; the rest were added by hand. */
export function winsFor(date: string, tasks: Pick<Task, 'id' | 'title' | 'status' | 'doneAt'>[], manual: string[] = [], dayStartHour = 0): Win[] {
  const finished = tasks
    .filter((t) => t.status === 'done' && t.doneAt !== undefined && dayKey(new Date(t.doneAt), dayStartHour) === date)
    .map((t) => ({ id: `task:${t.id}`, text: t.title }))
  return [...finished, ...manual.map((text, i) => ({ id: `day:${date}:${i}`, text }))]
}

/** Longest run of consecutive keys on which `done` is true. */
export function longestRun(keys: string[], done: (key: string) => boolean): number {
  let best = 0
  let run = 0
  for (const key of keys) {
    run = done(key) ? run + 1 : 0
    best = Math.max(best, run)
  }
  return best
}

/** The key with the highest positive score, or null. */
export function bestKey(keys: string[], score: (key: string) => number): string | null {
  let best: string | null = null
  let top = 0
  for (const key of keys) {
    const s = score(key)
    if (s > top) {
      top = s
      best = key
    }
  }
  return best
}

/** A week's wrapped opens on its last day and stays open. */
export function weekWrappedOpen(today: string, anyDayInWeek: string, weekStartsOn: 0 | 1): boolean {
  return today >= weekRange(anyDayInWeek, weekStartsOn).end
}

/** Calendar cells for "2026-12": leading blanks, then every day key. */
export function monthCells(month: string, weekStartsOn: 0 | 1): (string | null)[] {
  const first = parseISO(`${month}-01`)
  const blanks = (first.getDay() - weekStartsOn + 7) % 7
  const days = Array.from({ length: getDaysInMonth(first) }, (_, i) => `${month}-${String(i + 1).padStart(2, '0')}`)
  return [...new Array<null>(blanks).fill(null), ...days]
}

/** A capsule written in a month opens at midnight on the 1st of the next. */
export function capsuleUnlocksAt(month: string): number {
  return startOfMonth(addMonths(parseISO(`${month}-01`), 1)).getTime()
}

export function countdownText(unlocksAt: number, now: number): string {
  const days = differenceInCalendarDays(unlocksAt, now)
  if (days <= 0) return 'opens any moment'
  return days === 1 ? 'opens tomorrow' : `opens in ${days} days`
}
