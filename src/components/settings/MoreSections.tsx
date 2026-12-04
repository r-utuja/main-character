import { useCollection } from '../../hooks/useCollection'
import { PALETTE } from '../../lib/palette'
import { SEED_PROMPTS } from '../../lib/review-core'
import type { Ritual } from '../../types'
import { Button } from '../ui/Button'
import { ToggleSetting } from './controls'
import { SettingCard } from './fields'
import { StringList } from './StringList'
import { Toggle } from './Toggle'
import { useSettings } from './useSettings'

export function MvdSection() {
  const { settings, save } = useSettings()
  const { items } = useCollection<Omit<Ritual, 'id'>>('rituals')
  const rituals = items.filter((r) => !r.archived).sort((a, b) => a.order - b.order)
  const shown = settings.mvdRitualIds
  return (
    <>
      <SettingCard title="tiny to-dos" hint="what a minimum viable day starts with.">
        {(saved) => (
          <StringList
            items={settings.mvdTodos}
            itemName="tiny to-do"
            placeholder="new tiny to-do"
            onChange={(mvdTodos) => {
              save({ mvdTodos })
              saved()
            }}
          />
        )}
      </SettingCard>
      <SettingCard title="rituals on those days" hint="which ones show, in their tiny version.">
        {(saved) => (
          <>
            {rituals.length === 0 && <p className="m-0 text-sm text-muted">no rituals yet.</p>}
            {rituals.map((r) => (
              <div key={r.id} className="flex items-center justify-between gap-3">
                <span className="text-sm font-semibold">{r.name}</span>
                <Toggle
                  label={`show ${r.name} on minimum viable days`}
                  on={!shown || shown.includes(r.id)}
                  onChange={(next) => {
                    const ids = shown ?? rituals.map((x) => x.id)
                    save({ mvdRitualIds: next ? [...ids, r.id] : ids.filter((id) => id !== r.id) })
                    saved()
                  }}
                />
              </div>
            ))}
          </>
        )}
      </SettingCard>
    </>
  )
}

export function ReviewSection() {
  const { settings, save } = useSettings()
  return (
    <>
      <ToggleSetting title="day wrapped" hint="the click-through cards on the today review." field="dayWrapped" value={settings.dayWrapped} />
      <SettingCard title="prompt deck" hint="three are drawn each day.">
        {(saved) => (
          <>
            <StringList
              items={settings.promptDeck ?? SEED_PROMPTS}
              itemName="prompt"
              placeholder="new prompt"
              onChange={(promptDeck) => {
                save({ promptDeck })
                saved()
              }}
            />
            {settings.promptDeck && (
              <Button
                variant="ghost"
                className="self-start"
                onClick={() => {
                  save({ promptDeck: null })
                  saved()
                }}
              >
                back to the starter deck
              </Button>
            )}
          </>
        )}
      </SettingCard>
    </>
  )
}

export function AppearanceSection() {
  const { settings, save } = useSettings()
  const look = settings.appearance
  return (
    <>
      <SettingCard title="accent colour">
        {(saved) => (
          <div className="flex flex-wrap gap-2">
            {PALETTE.map((p) => (
              <button
                key={p.color}
                type="button"
                aria-label={p.name}
                aria-pressed={look.accent === p.color}
                onClick={() => {
                  save({ 'appearance.accent': p.color })
                  saved()
                }}
                className={`w-11 h-11 rounded-xl border-2 ${look.accent === p.color ? 'border-text -rotate-6' : 'border-transparent'}`}
                style={{ background: p.color }}
              />
            ))}
          </div>
        )}
      </SettingCard>
      <ToggleSetting title="dot grid background" field="appearance.dotGrid" value={look.dotGrid} />
      <ToggleSetting title="reduce motion" field="appearance.reduceMotion" value={look.reduceMotion} />
      <ToggleSetting title="compact density" hint="off = comfortable." field="appearance.compact" value={look.compact} />
    </>
  )
}

const SHORTCUTS: [string, string][] = [
  ['Ctrl + K', 'quick capture, from anywhere'],
  ['Space', 'start or pause the timer, on the pomodoro page'],
  ['Enter', 'save what you are typing'],
  ['Esc', 'close a panel or window'],
]

export function ShortcutsSection() {
  return (
    <SettingCard title="keyboard shortcuts">
      {() =>
        SHORTCUTS.map(([keys, what]) => (
          <div key={keys} className="flex flex-wrap items-center gap-3">
            <kbd className="font-mono text-xs font-semibold bg-surface-2 border border-line-strong rounded-md px-2 py-1 min-w-[76px] text-center">{keys}</kbd>
            <span className="text-sm">{what}</span>
          </div>
        ))
      }
    </SettingCard>
  )
}
