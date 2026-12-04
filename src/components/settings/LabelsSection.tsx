import { useState } from 'react'
import { useAuth } from '../../hooks/useAuth'
import { useLabels } from '../../hooks/useLabels'
import { addLabel, removeLabel, saveOrder, updateItem } from '../../lib/labels'
import { nextOrder } from '../../lib/labels-core'
import { PALETTE } from '../../lib/palette'
import { toast } from '../../lib/toast'
import type { Label, LabelKind } from '../../types'
import { LabelChip } from '../labels/LabelChip'
import { LabelPicker } from '../labels/LabelPicker'
import { Button } from '../ui/Button'
import { Segmented } from '../ui/Segmented'
import { SortableList } from '../ui/SortableList'
import { AddRow } from './AddRow'
import { SettingCard } from './fields'
import { LabelRow } from './LabelRow'

const HINTS: Record<LabelKind, string> = {
  activity: 'shared by tracking, to-dos, plans and pomodoro. weekly target 0 = no target.',
  money: 'what your spending gets filed under.',
  priority: 'top of the list = most important. drag to re-rank.',
}

export function LabelsSection() {
  const { user } = useAuth()
  const uid = user?.uid
  const [kind, setKind] = useState<LabelKind>('activity')
  const [sample, setSample] = useState<string>()
  const { all, active, loading } = useLabels(kind)
  const archived = all.filter((l) => l.archived)

  return (
    <>
      <div className="self-start">
        <Segmented
          label="Label kind"
          value={kind}
          onChange={(k) => {
            setKind(k)
            setSample(undefined)
          }}
          options={[
            { value: 'activity', label: 'activity' },
            { value: 'money', label: 'money' },
            { value: 'priority', label: 'priority' },
          ]}
        />
      </div>

      <SettingCard title={`${kind} labels`} hint={HINTS[kind]}>
        {(saved) => {
          const change = (l: Label, data: Partial<Label>) => {
            if (!uid) return
            updateItem(uid, 'labels', l.id, data)
            saved()
          }
          const remove = async (l: Label) => {
            if (!uid) return
            const result = await removeLabel(uid, l.id)
            toast(result === 'archived' ? `archived ${l.name}. your history keeps it.` : `removed ${l.name}.`)
          }
          return (
            <>
              {loading && <p className="m-0 font-mono text-xs text-muted">LOADING…</p>}
              {!loading && active.length === 0 && <p className="m-0 text-sm text-muted">no labels here yet. add one below.</p>}
              <SortableList
                key={kind}
                items={active}
                nameOf={(l) => l.name}
                onReorder={(ids) => {
                  if (!uid) return
                  saveOrder(uid, 'labels', [...ids, ...archived.map((l) => l.id)])
                  saved()
                }}
                render={(l) => <LabelRow label={l} onChange={(data) => change(l, data)} onRemove={() => void remove(l)} />}
              />
              <AddRow
                placeholder={`new ${kind} label`}
                onAdd={(name) => {
                  if (!uid) return
                  addLabel(uid, { kind, name, color: PALETTE[all.length % PALETTE.length].color, order: nextOrder(all), archived: false })
                  saved()
                }}
              />
              {archived.length > 0 && (
                <div className="flex flex-col gap-2 border-t border-[#2E2A36] pt-3">
                  <span className="font-mono text-[11px] tracking-[0.08em] text-muted">ARCHIVED</span>
                  {archived.map((l) => (
                    <div key={l.id} className="flex items-center justify-between gap-2">
                      <LabelChip label={l} selected={false} />
                      <Button variant="ghost" onClick={() => change(l, { archived: false })}>
                        restore
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </>
          )
        }}
      </SettingCard>

      <SettingCard title="try the picker" hint="this is how you'll choose a label around the app. nothing here is saved except a new label.">
        {() => <LabelPicker key={kind} kind={kind} value={sample} onChange={setSample} />}
      </SettingCard>
    </>
  )
}
