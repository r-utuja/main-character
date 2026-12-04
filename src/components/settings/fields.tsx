import { useEffect, useState, type ReactNode } from 'react'
import { Card } from '../ui/Card'
import { Tick } from '../ui/Tick'
import { inputCls } from './inputCls'

interface CardProps {
  title: string
  hint?: string
  /** Call `saved` after a change to flash the tick. */
  children: (saved: () => void) => ReactNode
}

/** One card per setting. Changes save instantly and the card says so for a moment. */
export function SettingCard({ title, hint, children }: CardProps) {
  const [stamp, setStamp] = useState(0)
  useEffect(() => {
    if (!stamp) return
    const timer = setTimeout(() => setStamp(0), 1800)
    return () => clearTimeout(timer)
  }, [stamp])

  return (
    <Card className="flex flex-col gap-3">
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h2 className="m-0 font-display text-[20px] font-extrabold tracking-[-0.02em]">{title}</h2>
          {hint && <p className="m-0 text-xs text-muted">{hint}</p>}
        </div>
        <span role="status" className="flex items-center gap-1 font-mono text-[11px] text-lime min-h-[20px]">
          {stamp > 0 && (
            <>
              <Tick /> saved
            </>
          )}
        </span>
      </div>
      {children(() => setStamp((n) => n + 1))}
    </Card>
  )
}

/** Numeric field that saves when you leave it. Out-of-range values snap back. */
export function NumberField({ value, min, max, step = 1, onCommit, label, width = 'w-28' }: { value: number; min: number; max: number; step?: number; onCommit: (n: number) => void; label: string; width?: string }) {
  const [text, setText] = useState(String(value))
  const [seen, setSeen] = useState(value)
  if (seen !== value) {
    setSeen(value)
    setText(String(value))
  }
  const commit = () => {
    const n = Number(text)
    if (text.trim() === '' || !Number.isFinite(n) || n < min || n > max) {
      setText(String(value))
      return
    }
    if (n !== value) onCommit(n)
  }
  return (
    <input
      type="number"
      inputMode="decimal"
      aria-label={label}
      min={min}
      max={max}
      step={step}
      value={text}
      onChange={(e) => setText(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
      className={`${inputCls} ${width} font-mono`}
    />
  )
}

/** Text field that saves when you leave it. An empty value snaps back. */
export function TextField({ value, onCommit, label, placeholder, allowEmpty = false }: { value: string; onCommit: (s: string) => void; label: string; placeholder?: string; allowEmpty?: boolean }) {
  const [text, setText] = useState(value)
  const [seen, setSeen] = useState(value)
  if (seen !== value) {
    setSeen(value)
    setText(value)
  }
  const commit = () => {
    if (!text.trim() && !allowEmpty) setText(value)
    else if (text.trim() !== value) onCommit(text.trim())
  }
  return (
    <input
      value={text}
      aria-label={label}
      placeholder={placeholder}
      onChange={(e) => setText(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
      className={`${inputCls} w-full min-w-0`}
    />
  )
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-[13px] font-semibold">{label}</span>
      {children}
    </div>
  )
}
