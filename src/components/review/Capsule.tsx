import { useState } from 'react'
import { doc, setDoc } from 'firebase/firestore'
import { format } from 'date-fns'
import { useAuth } from '../../hooks/useAuth'
import { db } from '../../lib/firebase'
import { capsuleUnlocksAt, countdownText } from '../../lib/review-core'
import { safeWrite } from '../../lib/write'
import type { Capsule as CapsuleDoc } from '../../types'
import { Button } from '../ui/Button'
import { Card } from '../ui/Card'
import { cardTitleCls, fieldCls } from '../ui/formClasses'

interface Props {
  month: string
  /** whether this is the month we are in */
  current: boolean
  capsule?: CapsuleDoc
  now: number
}

/** A letter to future me: written this month, locked until the 1st of the next. */
export function Capsule({ month, current, capsule, now }: Props) {
  const { user } = useAuth()
  const [text, setText] = useState('')
  const lock = () => {
    if (!user || !text.trim()) return
    const next: CapsuleDoc = { text: text.trim(), writtenAt: Date.now(), unlocksAt: capsuleUnlocksAt(month) }
    void safeWrite(() => setDoc(doc(db, 'users', user.uid, 'months', month), { capsule: next }, { merge: true }))
  }

  return (
    <Card className="flex flex-col gap-3">
      <h2 className={cardTitleCls}>time capsule</h2>
      {capsule && now >= capsule.unlocksAt ? (
        <>
          <span className="font-mono text-[11px] text-muted">written {format(capsule.writtenAt, 'd MMM yyyy').toLowerCase()}</span>
          <p className="m-0 text-[15px] whitespace-pre-wrap break-words">{capsule.text}</p>
        </>
      ) : capsule ? (
        <div className="rounded-2xl border-2 border-dashed border-college px-4 py-6 flex flex-col items-center gap-1">
          <span className="font-display text-2xl font-extrabold">locked</span>
          <span className="text-sm text-muted">{countdownText(capsule.unlocksAt, now)}</span>
        </div>
      ) : current ? (
        <>
          <textarea aria-label="letter to future me" placeholder="dear future me…" rows={5} value={text} onChange={(e) => setText(e.target.value)} className={`${fieldCls} py-3 resize-y`} />
          <p className="m-0 text-xs text-muted">once locked, it stays shut until the 1st of next month.</p>
          <Button onClick={lock} disabled={!text.trim()} className="self-start">
            lock it
          </Button>
        </>
      ) : (
        <p className="m-0 text-sm text-muted">no letter from this month.</p>
      )}
    </Card>
  )
}
