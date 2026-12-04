export function Toggle({ on, onChange, label }: { on: boolean; onChange: (on: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={() => onChange(!on)}
      className={`self-start min-h-[44px] min-w-[72px] rounded-full text-[13px] font-bold ${on ? 'bg-lime text-ink border-0' : 'bg-transparent text-muted border-[1.5px] border-line-strong'}`}
    >
      {on ? 'on' : 'off'}
    </button>
  )
}
