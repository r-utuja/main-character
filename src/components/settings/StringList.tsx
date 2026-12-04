import { AddRow } from './AddRow'
import { TextField } from './fields'

/** An editable list of short lines: edit in place, add, remove. */
export function StringList({ items, onChange, placeholder, itemName }: { items: string[]; onChange: (items: string[]) => void; placeholder: string; itemName: string }) {
  return (
    <>
      {items.length === 0 && <p className="m-0 text-sm text-muted">nothing here yet.</p>}
      <div className="flex flex-col gap-2 max-h-[420px] overflow-y-auto">
        {items.map((item, i) => (
          <div key={`${i}-${item}`} className="flex gap-2">
            <TextField label={`${itemName} ${i + 1}`} value={item} onCommit={(text) => onChange(items.map((x, j) => (j === i ? text : x)))} />
            <button type="button" aria-label={`remove ${item}`} onClick={() => onChange(items.filter((_, j) => j !== i))} className="w-11 h-11 shrink-0 bg-transparent border-0 text-muted">
              ×
            </button>
          </div>
        ))}
      </div>
      <AddRow placeholder={placeholder} onAdd={(text) => onChange([...items, text])} />
    </>
  )
}
