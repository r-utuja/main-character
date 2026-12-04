import { useState } from 'react'
import { useAuth } from '../../hooks/useAuth'
import { useUserDoc } from '../../hooks/useUserDoc'
import { deletePlan, dropPlan, savePlan, type PlanDraft } from '../../lib/plans'
import type { Horizon, Plan } from '../../types'
import { LabelPicker } from '../labels/LabelPicker'
import { Button } from '../ui/Button'
import { SidePanel } from '../ui/SidePanel'
import { capsCls, fieldCls } from '../ui/formClasses'

export function PlanPanel({ plan, onClose }: { plan: Plan; onClose: () => void }) {
  const { user } = useAuth()
  const { settings } = useUserDoc()
  const [sure, setSure] = useState(false)
  const [d, setD] = useState<PlanDraft>({
    title: plan.title,
    horizon: plan.horizon,
    deadline: plan.deadline,
    labelId: plan.labelId ?? '',
    note: plan.note ?? '',
  })
  const set = <K extends keyof PlanDraft>(key: K, value: PlanDraft[K]) => setD((prev) => ({ ...prev, [key]: value }))
  const valid = d.title.trim() && d.deadline

  return (
    <SidePanel
      title="plan"
      onClose={onClose}
      onSubmit={() => {
        if (!user || !valid) return
        savePlan(user.uid, plan.id, d, settings.weekStartsOn)
        onClose()
      }}
    >
      <label className="flex flex-col gap-1.5">
        <span className={capsCls}>GOAL</span>
        <input autoFocus value={d.title} onChange={(e) => set('title', e.target.value)} className={fieldCls} />
      </label>
      <div className="grid grid-cols-2 gap-3">
        <label className="flex flex-col gap-1.5">
          <span className={capsCls}>HORIZON</span>
          <select value={d.horizon} onChange={(e) => set('horizon', e.target.value as Horizon)} className={fieldCls}>
            <option value="day">daily</option>
            <option value="week">weekly</option>
            <option value="month">monthly</option>
          </select>
        </label>
        <label className="flex flex-col gap-1.5">
          <span className={capsCls}>DEADLINE</span>
          <input type="date" value={d.deadline} onChange={(e) => set('deadline', e.target.value)} className={fieldCls} />
        </label>
      </div>
      <div className="flex flex-col gap-1.5">
        <span className={capsCls}>LABEL</span>
        <LabelPicker kind="activity" value={d.labelId} onChange={(id) => set('labelId', id)} clearable />
      </div>
      <label className="flex flex-col gap-1.5">
        <span className={capsCls}>NOTE</span>
        <textarea rows={4} value={d.note} onChange={(e) => set('note', e.target.value)} className={`${fieldCls} py-2.5`} />
      </label>
      <div className="flex flex-wrap gap-2 mt-2">
        <Button type="submit" disabled={!valid}>
          save
        </Button>
        <Button
          variant="ghost"
          onClick={() => {
            if (user) dropPlan(user.uid, plan.id)
            onClose()
          }}
        >
          drop
        </Button>
        <Button
          variant="ghost"
          className="ml-auto"
          onClick={() => {
            if (!sure) return setSure(true)
            if (user) deletePlan(user.uid, plan.id)
            onClose()
          }}
        >
          {sure ? 'really delete?' : 'delete'}
        </Button>
      </div>
    </SidePanel>
  )
}
