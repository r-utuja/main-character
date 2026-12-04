const arrow = 'w-11 h-11 bg-transparent border-0 text-text text-xl disabled:opacity-30'

export function Arrows({ title, onEarlier, onLater, laterDisabled = false }: { title: string; onEarlier: () => void; onLater: () => void; laterDisabled?: boolean }) {
  return (
    <div className="flex items-center gap-0.5">
      <button type="button" aria-label="Earlier" onClick={onEarlier} className={`${arrow} -ml-3`}>
        ‹
      </button>
      <span className="font-mono text-xs tracking-[0.06em] text-muted">{title}</span>
      <button type="button" aria-label="Later" disabled={laterDisabled} onClick={onLater} className={arrow}>
        ›
      </button>
    </div>
  )
}
