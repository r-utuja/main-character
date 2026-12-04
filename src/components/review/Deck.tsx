import { useState, type ReactNode } from 'react'
import { textOn } from '../../lib/palette'
import { Button } from '../ui/Button'

export interface WrappedCard {
  title: string
  big: string
  sub?: string
  bg: string
  extra?: ReactNode
}

/** Big sticker cards, one at a time. */
export function Deck({ cards }: { cards: WrappedCard[] }) {
  const [index, setIndex] = useState(0)
  const i = Math.min(index, cards.length - 1)
  const card = cards[i]
  if (!card) return null
  const ink = textOn(card.bg)

  return (
    <div className="flex flex-col gap-3 max-w-[560px]">
      <div className="rounded-hero px-7 py-8 min-h-[260px] flex flex-col justify-between gap-4 -rotate-1" style={{ background: card.bg, color: ink }}>
        <span className="font-mono text-[11px] font-semibold tracking-[0.1em] uppercase">{card.title}</span>
        <span className="font-display text-[48px] leading-[0.98] font-extrabold tracking-[-0.03em] break-words">{card.big}</span>
        {card.sub && <span className="text-[15px] font-semibold whitespace-pre-line">{card.sub}</span>}
      </div>
      {card.extra}
      <div className="flex items-center justify-between gap-3">
        <Button variant="ghost" disabled={i === 0} onClick={() => setIndex(i - 1)}>
          back
        </Button>
        <span className="font-mono text-xs text-muted">
          {i + 1} / {cards.length}
        </span>
        <Button disabled={i === cards.length - 1} onClick={() => setIndex(i + 1)}>
          next
        </Button>
      </div>
    </div>
  )
}
