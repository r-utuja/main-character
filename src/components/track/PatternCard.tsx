import { useState } from 'react'
import { useAuth } from '../../hooks/useAuth'
import { hourLabel, shiftKey } from '../../lib/dates'
import type { BehindTarget } from '../../lib/metrics'
import { readPref, writePref } from '../../lib/prefs'
import { addTask } from '../../lib/tasks'
import type { LeakHour } from '../../lib/timeline'
import { toast } from '../../lib/toast'
import type { Label } from '../../types'
import { Button } from '../ui/Button'

interface Props {
  today: string
  leak: LeakHour | null
  behind: BehindTarget | null
  labels: Map<string, Label>
}

/** One pattern, one action. A repeated leak wins over a target running behind. */
export function PatternCard({ today, leak, behind, labels }: Props) {
  const { user } = useAuth()
  const key = `mc.pattern.${today}`
  const [dismissed, setDismissed] = useState(() => readPref(key) === '1')
  const name = behind ? (labels.get(behind.labelId)?.name ?? 'that label') : ''

  if (dismissed || (!leak && !behind)) return null

  const dismiss = () => {
    setDismissed(true)
    writePref(key, '1')
  }
  const title = leak ? `${hourLabel(leak.hour)}:00 slipped away on ${leak.days} days this week.` : `${name} is behind target this week.`
  const body = leak ? `want to give ${hourLabel(leak.hour)}:00 a walk and the easiest thing tomorrow?` : `${Math.round((behind?.shortBy ?? 0) * 10) / 10}h to go. one block tomorrow would help.`

  const plan = async () => {
    if (!user) return
    const tomorrow = shiftKey(today, 1)
    const title = leak ? `${hourLabel(leak.hour)}:00 → walk + easiest thing` : `a block of ${name}`
    void addTask(user.uid, { title, order: Date.now(), day: tomorrow, deadline: tomorrow, ...(behind && !leak ? { labelId: behind.labelId } : {}) })
    toast('added to your list for tomorrow.')
    dismiss()
  }

  return (
    <section className="relative bg-surface border-2 border-lime rounded-card px-5 pt-7 pb-5 mt-2.5 max-w-[620px] flex flex-col gap-2.5 shadow-hard-lime">
      <span className="absolute -top-[13px] left-[18px] bg-lime text-ink font-mono text-[11px] font-semibold tracking-[0.08em] px-[11px] py-1.5 rounded-lg -rotate-3">PATTERN SPOTTED</span>
      <h2 className="m-0 font-display text-[26px] leading-[1.05] font-extrabold tracking-[-0.02em]">{title}</h2>
      <p className="m-0 text-[14.5px] leading-[1.45] text-text-soft">{body}</p>
      <div className="flex gap-2.5 mt-1">
        <Button onClick={() => void plan()} className="shadow-none">
          add it for tomorrow
        </Button>
        <Button variant="ghost" onClick={dismiss}>
          not now
        </Button>
      </div>
    </section>
  )
}
