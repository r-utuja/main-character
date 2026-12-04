import { useEffect, type ReactNode } from 'react'

interface Props {
  title: string
  onClose: () => void
  onSubmit: () => void
  children: ReactNode
}

/** Right-hand editing panel. Esc and a click on the backdrop close it. */
export function SidePanel({ title, onClose, onSubmit, children }: Props) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/50" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <form
        role="dialog"
        aria-label={title}
        className="w-full max-w-[460px] h-full overflow-y-auto bg-surface border-l-[1.5px] border-line p-6 flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault()
          onSubmit()
        }}
      >
        <div className="flex justify-between items-center">
          <span className="font-mono text-xs text-muted uppercase tracking-[0.08em]">{title}</span>
          <button type="button" aria-label="Close" onClick={onClose} className="w-11 h-11 bg-transparent border-0 text-text text-xl">
            ×
          </button>
        </div>
        {children}
      </form>
    </div>
  )
}
