import { NumberField, SettingCard } from './fields'
import { Toggle } from './Toggle'
import { useSettings } from './useSettings'

export function ToggleSetting({ title, hint, field, value }: { title: string; hint?: string; field: string; value: boolean }) {
  const { save } = useSettings()
  return (
    <SettingCard title={title} hint={hint}>
      {(saved) => (
        <Toggle
          label={title}
          on={value}
          onChange={(on) => {
            save({ [field]: on })
            saved()
          }}
        />
      )}
    </SettingCard>
  )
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

export function NumberSetting({ title, hint, field, value, min, max, step }: NumberSettingProps) {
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
