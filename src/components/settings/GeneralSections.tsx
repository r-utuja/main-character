import { doc, updateDoc } from 'firebase/firestore'
import { useAuth } from '../../hooks/useAuth'
import { useUserDoc } from '../../hooks/useUserDoc'
import { db } from '../../lib/firebase'
import { safeWrite } from '../../lib/write'
import { NumberField, SettingCard, TextField } from './fields'
import { inputCls } from './inputCls'

/** Settings that live on the user document. */
function useSettings() {
  const { user } = useAuth()
  const { settings } = useUserDoc()
  const save = (data: Record<string, unknown>) => {
    if (user) void safeWrite(() => updateDoc(doc(db, 'users', user.uid), data))
  }
  return { settings, save }
}

interface NumberSettingProps {
  title: string
  hint?: string
  field: string
  value: number
  min: number
  max: number
  step?: number
}

function NumberSetting({ title, hint, field, value, min, max, step }: NumberSettingProps) {
  const { save } = useSettings()
  return (
    <SettingCard title={title} hint={hint}>
      {(saved) => (
        <NumberField
          label={title}
          value={value}
          min={min}
          max={max}
          step={step}
          width="w-40"
          onCommit={(n) => {
            save({ [field]: n })
            saved()
          }}
        />
      )}
    </SettingCard>
  )
}

export function DaySection() {
  const { settings, save } = useSettings()
  return (
    <>
      <SettingCard title="day starts at" hint="24h clock, always. the day runs 24 hours from here.">
        {(saved) => (
          <select
            aria-label="day starts at"
            value={settings.dayStartHour}
            onChange={(e) => {
              save({ dayStartHour: Number(e.target.value) })
              saved()
            }}
            className={`${inputCls} w-40 font-mono`}
          >
            {Array.from({ length: 24 }, (_, h) => (
              <option key={h} value={h}>
                {String(h).padStart(2, '0')}:00
              </option>
            ))}
          </select>
        )}
      </SettingCard>
      <NumberSetting title="reality factor" hint="how much longer things take than you think. 1.4 is typical." field="realityFactor" value={settings.realityFactor} min={1} max={3} step={0.1} />
    </>
  )
}

const POMODORO: { key: 'focus' | 'short' | 'long' | 'longEvery' | 'dailyGoal'; title: string; min: number; max: number }[] = [
  { key: 'focus', title: 'focus length (min)', min: 1, max: 180 },
  { key: 'short', title: 'short break (min)', min: 1, max: 60 },
  { key: 'long', title: 'long break (min)', min: 1, max: 90 },
  { key: 'longEvery', title: 'long break every', min: 2, max: 8 },
  { key: 'dailyGoal', title: 'daily goal (pomodoros)', min: 1, max: 20 },
]

export function PomodoroSection() {
  const { settings } = useSettings()
  return (
    <>
      {POMODORO.map((p) => (
        <NumberSetting key={p.key} title={p.title} field={`pomodoro.${p.key}`} value={settings.pomodoro[p.key]} min={p.min} max={p.max} />
      ))}
    </>
  )
}

export function BoardSection() {
  const { settings } = useSettings()
  return (
    <>
      <NumberSetting title="done stays visible (hours)" hint="after this, a done to-do leaves the board. it is kept for reviews." field="doneVisibleHours" value={settings.doneVisibleHours} min={1} max={720} />
      <NumberSetting title="ongoing limit" hint="how many to-dos can be ongoing at once. 0 = no limit." field="ongoingLimit" value={settings.ongoingLimit} min={0} max={50} />
    </>
  )
}

export function MoneySection() {
  const { settings } = useSettings()
  return <NumberSetting title="monthly budget (₹)" field="monthlyBudget" value={settings.monthlyBudget} min={0} max={10000000} step={100} />
}

export function MvdSection() {
  const { settings, save } = useSettings()
  return (
    <SettingCard title="tiny wins" hint="the 3 shown when you switch to a minimum viable day.">
      {(saved) =>
        settings.mvdTasks.map((task, i) => (
          <TextField
            key={i}
            label={`tiny win ${i + 1}`}
            value={task}
            onCommit={(text) => {
              const next = [...settings.mvdTasks]
              next[i] = text
              save({ mvdTasks: next })
              saved()
            }}
          />
        ))
      }
    </SettingCard>
  )
}
