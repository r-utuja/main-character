import { useDay } from '../../hooks/useDay'
import { MOODS, moodColor } from '../../lib/review-core'
import type { DayReview, Vibe } from '../../types'
import { Card } from '../ui/Card'
import { capsCls, cardTitleCls, loadingCls } from '../ui/formClasses'
import { NextBox } from './NextBox'
import { ParkedList } from './ParkedList'
import { SaveInput } from './SaveInput'
import { Scale } from './Scale'

/** One calm column: how it felt, how satisfied, three short lines, parked thoughts. */
export function Today({ today }: { today: string }) {
  const { day, loading, patch } = useDay(today)

  if (loading) return <p className={loadingCls}>LOADING…</p>

  const saveVibe = (vibe: Vibe) => void patch({ vibe })
  const saveReview = (review: DayReview) => void patch({ review })
  const box = (field: 'win' | 'learned', label: string) => (
    <label className="flex flex-col gap-1.5">
      <span className="text-sm font-semibold">{label}</span>
      <SaveInput key={day.review?.[field] ?? ''} label={label} value={day.review?.[field] ?? ''} onSave={(v) => saveReview({ [field]: v.trim() })} />
    </label>
  )

  return (
    <div className="flex flex-col gap-[22px] w-full max-w-[620px]">
      <Card className="flex flex-col gap-4">
        <h2 className={cardTitleCls}>vibe check</h2>
        <Scale label="MOOD" colors={MOODS} value={day.vibe?.mood} onPick={(mood) => saveVibe({ mood })} />
        <Scale label="ENERGY" colors={MOODS} value={day.vibe?.energy} onPick={(energy) => saveVibe({ energy })} />
        <div className="flex flex-col gap-1.5">
          <span className={capsCls}>YOUR DAY IN ONE WORD</span>
          <SaveInput key={day.vibe?.word ?? ''} label="your day in one word" value={day.vibe?.word ?? ''} onSave={(word) => saveVibe({ word: word.trim() })} />
        </div>
      </Card>

      <Card className="flex flex-col gap-3">
        <h2 className={cardTitleCls}>how satisfied are you with today?</h2>
        <Scale label="SATISFACTION" colors={Array.from({ length: 10 }, (_, i) => moodColor(i + 1, 10))} value={day.satisfaction} onPick={(satisfaction) => void patch({ satisfaction })} />
      </Card>

      <Card className="flex flex-col gap-4">
        {box('win', 'a win from today')}
        {box('learned', 'something i learned')}
        <NextBox key={day.review?.next ?? ''} value={day.review?.next ?? ''} onSave={(next) => saveReview({ next })} />
      </Card>

      <ParkedList />
    </div>
  )
}
