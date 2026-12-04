// All Firestore document types. Everything lives under users/{uid}.

export type WorkCat = 'college' | 'placement' | 'exploration' | 'startup' | 'other'
export type SlotCat = WorkCat | 'sleep' | 'leak'
export type Priority = 'high' | 'med' | 'low'
export type TicketStatus = 'todo' | 'progress' | 'review' | 'done'
export type TimerMode = 'focus' | 'short' | 'long'
export type LabelKind = 'activity' | 'money' | 'priority'
export type TaskStatus = 'todo' | 'ongoing' | 'review' | 'done'
export type MigrationStep = 'base' | 'tasks' | 'time' | 'money' | 'unarchive' | 'mvd' | 'entries' | 'goals'

export interface Entry {
  id: string
  /** the day the block belongs to */
  date: string
  /** "HH:MM" */
  start: string
  end: string
  labelId: string | null
  note?: string
  source: 'manual' | 'pomodoro'
  sessionId?: string
}

export interface Goal {
  id: string
  title: string
  /** "YYYY-MM" */
  month: string
  deadline: string
  labelId?: string
  note?: string
  done: boolean
  doneAt?: number
  createdAt: number
}

export interface Milestone {
  id: string
  goalId: string
  title: string
  /** ISO week, "2026-W50" */
  week: string
  deadline: string
  done: boolean
  doneAt?: number
  createdAt: number
}

export interface PomodoroSettings {
  focus: number
  short: number
  long: number
  longEvery: number
  dailyGoal: number
  autoStartBreaks: boolean
  sound: boolean
  /** 0 to 100 */
  volume: number
  tabTitle: boolean
}

export interface Appearance {
  accent: string
  dotGrid: boolean
  reduceMotion: boolean
  compact: boolean
}

export type Horizon = 'day' | 'week' | 'month'

export interface Plan {
  id: string
  title: string
  horizon: Horizon
  /** "2026-12-04" | "2026-W49" | "2026-12" */
  period: string
  deadline: string
  labelId?: string
  note?: string
  done: boolean
  doneAt?: number
  /** "drop" hides a plan without deleting it */
  dropped?: boolean
  createdAt: number
}

export interface ActiveTimer {
  mode: TimerMode
  endsAt?: number // ms, while running
  remainingMs?: number // while paused
  session: number // 1-4
  taskId?: string
  taskTitle?: string
  labelId?: string
  /** when the current run was first started */
  startedAt?: number
  /** full length of the current run, fixed when it starts */
  totalMs?: number
  /** v1 */
  cat?: WorkCat
}

export interface UserDoc {
  name: string
  email: string
  createdAt: number
  dayStartHour: number
  pomodoro: PomodoroSettings
  monthlyBudget: number
  /** v1, read by the migration */
  weeklyBudgetHours?: Record<'college' | 'placement' | 'exploration' | 'startup', number>
  mvdTasks?: string[]
  activeTimer?: ActiveTimer | null
  /** 0 = Sunday, 1 = Monday */
  weekStartsOn: 0 | 1
  avatarColor: string
  pomodoroCountResetAt?: number
  doneVisibleHours: number
  /** 0 = no limit */
  ongoingLimit: number
  currency: string
  /** v2 default list, read by the migration */
  mvdTodos?: string[]
  /** null = every ritual shows on a minimum viable day */
  mvdRitualIds: string[] | null
  promptDeck: string[] | null
  dayWrapped: boolean
  appearance: Appearance
  /** 2 once every v2 migration step has run. */
  schemaVersion?: number
  migrated?: Partial<Record<MigrationStep, boolean>>
}

export interface Slot {
  /** activity label id. v1 slots only have `cat`. */
  labelId?: string
  /** free-text note */
  label?: string
  cat?: SlotCat
}

export interface TinyTodo {
  id: string
  text: string
  done: boolean
}

export interface Vibe {
  mood?: number
  energy?: number
  word?: string
}

export interface DayReview {
  win?: string
  learned?: string
  next?: string
}

export interface Big3Task {
  id: string
  title: string
  cat: WorkCat
  estMin: number
  done: boolean
  ticketId?: string
}

export interface DayDoc {
  actual: Record<string, Slot>
  mvd: boolean
  /** ritual id -> how it was done */
  habits: Record<string, 'full' | 'tiny'>
  /** minimum viable day list */
  mvdTodos?: TinyTodo[]
  vibe?: Vibe
  prompts?: { q: string; a: string }[]
  wins?: string[]
  /** 1 to 10 */
  satisfaction?: number
  review?: DayReview
  // v1 fields, kept in the database and no longer shown
  plan?: Record<string, Slot>
  big3?: Big3Task[]
  mvdDone?: boolean[]
  journal?: { win: string; lesson: string; tomorrow: string }
}

export interface Label {
  id: string
  kind: LabelKind
  name: string
  color: string
  order: number
  /** activity labels only */
  isLeak?: boolean
  /** activity labels only, hours per week */
  weeklyTargetHours?: number
  /** money labels only, per month */
  monthlyBudget?: number
}

export interface Ritual {
  id: string
  name: string
  icon: string
  color: string
  tiny: string
  /** ISO weekdays it applies to: 1 = Monday ... 7 = Sunday. */
  days: number[]
  order: number
  archived: boolean
}

/** A v1 habit document, only read by the migration. */
export type Habit = Omit<Ritual, 'days'>

export interface Task {
  id: string
  title: string
  labelId?: string
  priorityId?: string
  status: TaskStatus
  order: number
  deadline?: string
  /** v2 plans, read by the migration */
  planId?: string
  goalId?: string
  milestoneId?: string
  /** "YYYY-MM-DD" it is meant for */
  day?: string
  note?: string
  createdAt: number
  startedAt?: number
  doneAt?: number
  archived: boolean
}

export interface Subtask {
  text: string
  done: boolean
}

export interface Ticket {
  id: string
  key: string
  title: string
  cat: WorkCat
  points: number
  priority: Priority
  status: TicketStatus
  sprintId?: string
  epicId?: string
  due?: string
  blocked: boolean
  blockedReason: string
  subtasks: Subtask[]
  createdAt: number
  doneAt?: number
}

export interface Session {
  id: string
  labelId?: string
  date: string
  start: number
  end: number
  minutes: number
  plannedMin?: number
  actualMin?: number
  finishedEarly?: boolean
  taskId?: string
  taskTitle: string
  /** v1 */
  cat?: WorkCat
  ticketId?: string
}

export interface Expense {
  id: string
  labelId?: string
  date: string
  ts: number
  amount: number
  /** v1 */
  cat?: string
  note: string
}

export interface Parked {
  id: string
  text: string
  createdAt: number
  cleared: boolean
}

export interface WeekDoc {
  highlightWinId?: string
  // v1
  worked?: string
  didnt?: string
  change?: string
}

export interface Capsule {
  text: string
  writtenAt: number
  unlocksAt: number
}

export interface MonthDoc {
  capsule?: Capsule
}

export type DayRow = Partial<DayDoc> & { id: string }
