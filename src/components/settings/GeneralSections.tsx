import { useLabels } from '../../hooks/useLabels'
import { updateItem } from '../../lib/labels'
import { ColorPicker } from '../labels/ColorPicker'
import { NumberSetting, ToggleSetting } from './controls'
import { NumberField, SettingCard, TextField } from './fields'
import { inputCls } from './inputCls'
import { useSettings } from './useSettings'

export function ProfileSection() {
  const { settings, save } = useSettings()
  return (
    <>
      <SettingCard title="name" hint="what the dashboard calls you.">
        {(saved) => (
          <TextField
            label="name"
            value={settings.name}
            onCommit={(name) => {
              save({ name })
              saved()
            }}
          />
        )}
      </SettingCard>
      <SettingCard title="avatar colour">
        {(saved) => (
          <ColorPicker
            value={settings.avatarColor}
            onChange={(avatarColor) => {
              save({ avatarColor })
              saved()
            }}
          />
        )}
      </SettingCard>
    </>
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
      <SettingCard title="week starts on">
        {(saved) => (
          <select
            aria-label="week starts on"
            value={settings.weekStartsOn}
            onChange={(e) => {
              save({ weekStartsOn: Number(e.target.value) })
              saved()
            }}
            className={`${inputCls} w-40`}
          >
            <option value={1}>monday</option>
            <option value={0}>sunday</option>
          </select>
        )}
      </SettingCard>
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
  const pomo = settings.pomodoro
  return (
    <>
      {POMODORO.map((p) => (
        <NumberSetting key={p.key} title={p.title} field={`pomodoro.${p.key}`} value={pomo[p.key]} min={p.min} max={p.max} />
      ))}
      <ToggleSetting title="auto-start breaks" field="pomodoro.autoStartBreaks" value={pomo.autoStartBreaks} />
      <ToggleSetting title="sound" field="pomodoro.sound" value={pomo.sound} />
      <NumberSetting title="volume (0–100)" field="pomodoro.volume" value={pomo.volume} min={0} max={100} />
      <ToggleSetting title="countdown in tab title" field="pomodoro.tabTitle" value={pomo.tabTitle} />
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
  const { settings, save, uid } = useSettings()
  const { active } = useLabels('money')
  return (
    <>
      <SettingCard title="currency symbol">
        {(saved) => (
          <TextField
            label="currency symbol"
            value={settings.currency}
            onCommit={(s) => {
              save({ currency: s.slice(0, 4) })
              saved()
            }}
          />
        )}
      </SettingCard>
      <NumberSetting title="monthly budget" field="monthlyBudget" value={settings.monthlyBudget} min={0} max={10000000} step={100} />
      <SettingCard title="budget per label" hint="optional. 0 = no budget for that label.">
        {(saved) =>
          active.map((l) => (
            <div key={l.id} className="flex items-center justify-between gap-3">
              <span className="text-sm font-semibold">{l.name}</span>
              <NumberField
                label={`monthly budget for ${l.name}`}
                value={l.monthlyBudget ?? 0}
                min={0}
                max={10000000}
                step={100}
                onCommit={(n) => {
                  if (!uid) return
                  updateItem(uid, 'labels', l.id, { monthlyBudget: n })
                  saved()
                }}
              />
            </div>
          ))
        }
      </SettingCard>
    </>
  )
}
