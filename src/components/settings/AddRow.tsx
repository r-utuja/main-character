import { useState } from 'react'
import { Button } from '../ui/Button'
import { inputCls } from './inputCls'

export function AddRow({ placeholder, onAdd }: { placeholder: string; onAdd: (name: string) => void }) {
  const [name, setName] = useState('')
  return (
    <form
      className="flex gap-2 border-t border-[#2E2A36] pt-3"
      onSubmit={(e) => {
        e.preventDefault()
        if (!name.trim()) return
        onAdd(name.trim())
        setName('')
      }}
    >
      <input value={name} onChange={(e) => setName(e.target.value)} placeholder={placeholder} aria-label={placeholder} className={`${inputCls} flex-1 min-w-0`} />
      <Button type="submit" disabled={!name.trim()}>
        add
      </Button>
    </form>
  )
}
