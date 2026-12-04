import { useState } from 'react'
import { useAuth } from '../../hooks/useAuth'
import { useCollection } from '../../hooks/useCollection'
import { addRitual, deleteRitual, saveOrder, updateItem } from '../../lib/labels'
import { nextOrder } from '../../lib/labels-core'
import { PALETTE } from '../../lib/palette'
import { EVERY_DAY } from '../../lib/rituals-core'
import { toast } from '../../lib/toast'
import type { Ritual } from '../../types'
import { Button } from '../ui/Button'
import { Modal } from '../ui/Modal'
import { SortableList } from '../ui/SortableList'
import { AddRow } from './AddRow'
import { SettingCard } from './fields'
import { RitualRow } from './RitualRow'

export function RitualsSection() {
  const { user } = useAuth()
  const uid = user?.uid
  const { items, loading } = useCollection<Omit<Ritual, 'id'>>('rituals')
  const [deleting, setDeleting] = useState<Ritual | null>(null)
  const all = [...items].sort((a, b) => a.order - b.order)
  const active = all.filter((r) => !r.archived)
  const archived = all.filter((r) => r.archived)

  return (
    <SettingCard title="your rituals" hint="small daily things. drag to reorder.">
      {(saved) => {
        const change = (r: Ritual, data: Partial<Ritual>) => {
          if (!uid) return
          updateItem(uid, 'rituals', r.id, data)
          saved()
        }
        return (
          <>
            {loading && <p className="m-0 font-mono text-xs text-muted">LOADING…</p>}
            {!loading && active.length === 0 && <p className="m-0 text-sm text-muted">no rituals yet. add one below.</p>}
            <SortableList
              items={active}
              nameOf={(r) => r.name}
              onReorder={(ids) => {
                if (!uid) return
                saveOrder(uid, 'rituals', [...ids, ...archived.map((r) => r.id)])
                saved()
              }}
              render={(r) => <RitualRow ritual={r} onChange={(data) => change(r, data)} onRemove={() => setDeleting(r)} />}
            />
            <AddRow
              placeholder="new ritual, e.g. stretch"
              onAdd={(name) => {
                if (!uid) return
                const order = nextOrder(all)
                addRitual(uid, { name, icon: 'dot', color: PALETTE[order % PALETTE.length].color, tiny: '', days: EVERY_DAY, order, archived: false })
                saved()
              }}
            />
            {archived.length > 0 && (
              <div className="flex flex-col gap-2 border-t border-[#2E2A36] pt-3">
                <span className="font-mono text-[11px] tracking-[0.08em] text-muted">ARCHIVED</span>
                {archived.map((r) => (
                  <div key={r.id} className="flex items-center justify-between gap-2">
                    <span className="text-sm text-muted">{r.name}</span>
                    <Button variant="ghost" onClick={() => change(r, { archived: false })}>
                      restore
                    </Button>
                  </div>
                ))}
              </div>
            )}
            <Modal open={deleting !== null} onClose={() => setDeleting(null)} title="delete ritual">
              <h2 className="m-0 mb-1 font-display text-[22px] font-extrabold">delete “{deleting?.name}”?</h2>
              <p className="mt-0 mb-4 text-sm text-text-soft">it goes for good, along with its streak.</p>
              <div className="flex gap-2">
                <Button
                  onClick={() => {
                    if (uid && deleting) {
                      deleteRitual(uid, deleting.id)
                      toast(`deleted ${deleting.name}.`)
                    }
                    setDeleting(null)
                  }}
                >
                  delete
                </Button>
                <Button variant="ghost" onClick={() => setDeleting(null)}>
                  keep it
                </Button>
              </div>
            </Modal>
          </>
        )
      }}
    </SettingCard>
  )
}
