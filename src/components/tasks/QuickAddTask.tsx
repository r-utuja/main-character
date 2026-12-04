import { useState } from 'react'
import { Button } from '../ui/Button'
import { fieldCls } from '../ui/formClasses'

/** Type, press Enter, done. */
export function QuickAdd({ placeholder, onAdd }: { placeholder: string; onAdd: (title: string) => void }) {
  const [title, setTitle] = useState('')
  return (
    <form
      className="flex gap-2"
      onSubmit={(e) => {
        e.preventDefault()
        if (!title.trim()) return
        onAdd(title.trim())
        setTitle('')
      }}
    >
      <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder={placeholder} aria-label={placeholder} className={`${fieldCls} flex-1 min-w-0`} />
      <Button type="submit" disabled={!title.trim()}>
        add
      </Button>
    </form>
  )
}
