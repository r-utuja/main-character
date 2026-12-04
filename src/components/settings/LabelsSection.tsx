import { useState } from 'react'
import { useAuth } from '../../hooks/useAuth'
import { useLabels } from '../../hooks/useLabels'
import { addLabel, saveOrder, updateItem } from '../../lib/labels'
import { nextOrder } from '../../lib/labels-core'
import { PALETTE } from '../../lib/palette'
import type { Label, LabelKind } from '../../types'
import { useDeleteLabel } from '../labels/useDeleteLabel'
import { Segmented } from '../ui/Segmented'
import { SortableList } from '../ui/SortableList'
import { AddRow } from './AddRow'
import { SettingCard } from './fields'
import { LabelRow } from './LabelRow'

const HINTS: Record<LabelKind, string> = {
  activity: 'shared by tracking, to-dos, goals and pomodoro. weekly target 0 = no target.',
  money: 'what your spending gets filed under.',
  priority: 'top of the list = most important. drag to re-rank.',
}

export function LabelsSection() {
  const { user } = useAuth()
  const uid = user?.uid
  const [kind, setKind] = useState<LabelKind>('activity')
  const { all, loading } = useLabels(kind)
  const remove = useDeleteLabel(kind)

  return (
    <>
      <div className="self-start">
        <Segmented
          label="Label kind"
          value={kind}
          onChange={setKind}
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
          return (
            <>
              {loading && <p className="m-0 font-mono text-xs text-muted">LOADING…</p>}
              {!loading && all.length === 0 && <p className="m-0 text-sm text-muted">no labels here yet. add one below.</p>}
              <SortableList
                key={kind}
                items={all}
                nameOf={(l) => l.name}
                onReorder={(ids) => {
                  if (!uid) return
                  saveOrder(uid, 'labels', ids)
                  saved()
                }}
                render={(l) => <LabelRow label={l} onChange={(data) => change(l, data)} onRemove={() => remove.ask(l)} />}
              />
              <AddRow
                placeholder={`new ${kind} label`}
                onAdd={(name) => {
                  if (!uid) return
                  addLabel(uid, { kind, name, color: PALETTE[all.length % PALETTE.length].color, order: nextOrder(all) })
                  saved()
                }}
              />
            </>
          )
        }}
      </SettingCard>
      {remove.dialog}
    </>
  )
}
