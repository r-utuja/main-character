import { useState } from 'react'
import { fieldCls } from '../ui/formClasses'

/** A one-line optional answer that saves when you leave it. */
export function SaveInput({ label, value, onSave }: { label: string; value: string; onSave: (v: string) => void }) {
  const [text, setText] = useState(value)
  return (
    <input
      aria-label={label}
      placeholder={label}
      value={text}
      onChange={(e) => setText(e.target.value)}
      onBlur={() => text !== value && onSave(text)}
      onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
      className={`${fieldCls} w-full min-w-0`}
    />
  )
}
