import type { Ritual } from '../../types'
import { RitualIcon } from '../rituals/RitualIcon'

export interface RitualView {
  habit: Ritual
  done: boolean
  streak: number
  missed: boolean
}

interface Props {
  mvd: boolean
  rituals: RitualView[]
  onToggle: (habit: Ritual, done: boolean) => void
}

export function Rituals({ mvd, rituals, onToggle }: Props) {
  return (
    <section className="bg-surface border-[1.5px] border-line rounded-card px-4 pt-[18px] pb-4 flex flex-col gap-3.5">
      <div className="flex justify-between items-baseline px-1">
        <h2 className="m-0 font-display text-[22px] font-extrabold tracking-[-0.02em]">rituals</h2>
        <span className="font-mono text-[11px] text-muted">{mvd ? 'tiny versions count' : 'never miss twice'}</span>
      </div>
      {rituals.length === 0 ? (
        <p className="m-0 px-1 text-sm text-muted">nothing on for today. rituals live in settings.</p>
      ) : (
        <div className="grid gap-1 [grid-template-columns:repeat(auto-fit,minmax(62px,1fr))]">
          {rituals.map(({ habit, done, streak, missed }) => {
            const showMissed = missed && !done
            const btn = done
              ? { background: habit.color, border: `2px solid ${habit.color}`, color: '#121016' }
              : showMissed
                ? { background: 'transparent', border: '2.5px dashed #FFA36C', color: '#F3EFE7' }
                : { background: 'transparent', border: '2px solid #7A7188', color: '#F3EFE7' }
            let sub = `${streak}d`
            let subCls = 'text-muted'
            if (mvd) {
              sub = habit.tiny
              subCls = 'text-college'
            } else if (showMissed) {
              sub = 'save it'
              subCls = 'text-startup font-semibold'
            } else if (missed && done) {
              sub = 'saved'
              subCls = 'text-lime font-semibold'
            }
            return (
              <div key={habit.id} className="flex flex-col items-center gap-1.5 text-center">
                <button
                  type="button"
                  aria-label={`${habit.name}, ${done ? 'done today' : 'not done yet'}`}
                  aria-pressed={done}
                  onClick={() => onToggle(habit, !done)}
                  className="w-[54px] h-[54px] rounded-full box-border flex items-center justify-center p-0"
                  style={btn}
                >
                  <RitualIcon icon={habit.icon} />
                </button>
                <span className="text-xs font-semibold">{habit.name}</span>
                <span className={`font-mono text-[10.5px] ${subCls}`}>{sub}</span>
              </div>
            )
          })}
        </div>
      )}
    </section>
  )
}
