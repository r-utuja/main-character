import type { TinyTodo } from '../../types'
import { QuickAdd } from '../tasks/QuickAddTask'
import { Checkbox } from '../ui/Checkbox'
import { cardTitleCls } from '../ui/formClasses'

interface Props {
  todos: TinyTodo[]
  onChange: (todos: TinyTodo[]) => void
}

/** The minimum viable day list. No deadlines, no priorities, nothing counting what is left. */
export function TinyTodos({ todos, onChange }: Props) {
  return (
    <section className="bg-surface border-[1.5px] border-line rounded-card px-5 py-[18px] flex flex-col gap-2">
      <h2 className={cardTitleCls}>tiny to-dos</h2>
      {todos.map((t) => (
        <div key={t.id} className="flex items-center gap-1.5">
          <Checkbox checked={t.done} label={`done: ${t.text}`} onChange={(done) => onChange(todos.map((x) => (x.id === t.id ? { ...x, done } : x)))} />
          <span className={`flex-1 min-w-0 text-[15px] font-semibold break-words ${t.done ? 'line-through text-muted' : ''}`}>{t.text}</span>
          <button type="button" aria-label={`remove ${t.text}`} onClick={() => onChange(todos.filter((x) => x.id !== t.id))} className="w-11 h-11 bg-transparent border-0 text-muted">
            ×
          </button>
        </div>
      ))}
      {todos.length === 0 && <p className="m-0 text-sm text-muted">nothing here. add something very small, or nothing at all.</p>}
      <QuickAdd placeholder="one tiny thing" onAdd={(text) => onChange([...todos, { id: crypto.randomUUID(), text, done: false }])} />
    </section>
  )
}
